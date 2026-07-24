import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_CREDENTIALS"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  INVALID_CREDENTIALS: 401,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
};

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }

  get status(): number {
    return STATUS_BY_CODE[this.code];
  }
}

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ success: true, data }, init);
}

export function fail(
  code: ApiErrorCode,
  message: string,
  details?: unknown
): NextResponse {
  return NextResponse.json(
    { success: false, error: { code, message, details } },
    { status: STATUS_BY_CODE[code] }
  );
}

/**
 * Converts a thrown error into a response. Unexpected errors are logged
 * server-side and reported generically so internals are never leaked.
 */
export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return fail(error.code, error.message, error.details);
  }

  if (error instanceof ZodError) {
    return fail("VALIDATION_ERROR", "Request validation failed", {
      issues: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  console.error("Unhandled API error:", error);

  return fail("INTERNAL_ERROR", "Something went wrong. Please try again.");
}
