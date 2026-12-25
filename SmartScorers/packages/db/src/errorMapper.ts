import { Prisma } from "./generated/prisma/client.js";

export type MappedDbError =
  | { kind: "conflict"; message: string; fields?: string[] }
  | { kind: "not_found"; message: string }
  | { kind: "foreign_key"; message: string; field?: string }
  | { kind: "bad_request"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items = value.filter((item): item is string => typeof item === "string" && item.length > 0);
  return items.length > 0 ? items : undefined;
}

function extractTargetFields(meta: Record<string, unknown> | undefined): string[] | undefined {
  if (!meta) {
    return undefined;
  }

  const directTarget = readStringArray(meta["target"]);
  if (directTarget) {
    return directTarget;
  }

  if (typeof meta["target"] === "string" && meta["target"].length > 0) {
    return [meta["target"]];
  }

  const adapterError = meta["driverAdapterError"];
  if (!isRecord(adapterError)) {
    return undefined;
  }
  const cause = adapterError["cause"];
  if (!isRecord(cause)) {
    return undefined;
  }
  const constraint = cause["constraint"];
  if (!isRecord(constraint)) {
    return undefined;
  }
  return readStringArray(constraint["fields"]);
}

/** Map Prisma errors to database-agnostic domain error descriptors. */
export function mapPrismaError(err: unknown): MappedDbError | null {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const fields = extractTargetFields(err.meta);
      return {
        kind: "conflict",
        message: fields?.length
          ? `A record with the same ${fields.join(", ")} already exists`
          : "A record with conflicting unique values already exists",
        ...(fields ? { fields } : {}),
      };
    }

    if (err.code === "P2025") {
      return {
        kind: "not_found",
        message: "Requested record was not found",
      };
    }

    if (err.code === "P2003") {
      const fieldName = typeof err.meta?.["field_name"] === "string" ? err.meta["field_name"] : undefined;
      return {
        kind: "foreign_key",
        message: "Referenced record does not exist or is still in use",
        ...(fieldName ? { field: fieldName } : {}),
      };
    }

    if (err.code === "P2000") {
      return {
        kind: "bad_request",
        message: "Input value exceeds column length limit",
      };
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return {
      kind: "bad_request",
      message: "Invalid database query payload",
    };
  }

  return null;
}
