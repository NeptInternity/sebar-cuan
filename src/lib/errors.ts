// Domain errors thrown by services. Services never build HTTP responses; the
// API layer (src/lib/api.ts) maps each kind to a status code.
export type ServiceErrorKind =
  | "not_found"
  | "conflict"
  | "invalid"
  | "forbidden"
  | "limit"
  | "unavailable";

export class ServiceError extends Error {
  constructor(
    public kind: ServiceErrorKind,
    public code: string,
    message: string,
    public details?: { field: string; message: string }[],
  ) {
    super(message);
  }
}

export const notFound = (message = "Data tidak ditemukan.") =>
  new ServiceError("not_found", "NOT_FOUND", message);
export const invalid = (code: string, message: string, field?: string) =>
  new ServiceError(
    "invalid",
    code,
    message,
    field ? [{ field, message }] : undefined,
  );
export const conflict = (code: string, message: string) =>
  new ServiceError("conflict", code, message);
