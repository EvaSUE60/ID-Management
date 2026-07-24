import type { NextRequest } from "next/server";
import { getSession, type AuthSession } from "@/src/lib/auth/session";
import { ApiError, handleRouteError } from "@/src/lib/api/response";
import type { Permission } from "@/src/lib/auth/access";

type RouteHandler<C> = (request: NextRequest, context: C) => Promise<Response>;

type AuthedHandler<C> = (
  request: NextRequest,
  context: C,
  session: AuthSession
) => Promise<Response>;

interface GuardOptions {
  /** Every listed permission is required. */
  requires?: Permission | Permission[];
  /** At least one of the listed permissions is required. */
  requiresAny?: Permission[];
}

/** Wraps a public route so thrown `ApiError`s become proper JSON responses. */
export function withErrorHandling<C = unknown>(
  handler: RouteHandler<C>
): RouteHandler<C> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      return handleRouteError(error);
    }
  };
}

/**
 * Server-enforced authentication + RBAC for a route handler. The session is
 * resolved from the signed cookie and re-checked against the database on every
 * request, so revoked or exited accounts lose access immediately.
 */
export function withAuth<C = unknown>(
  handler: AuthedHandler<C>,
  options: GuardOptions = {}
): RouteHandler<C> {
  return async (request, context) => {
    try {
      const session = await getSession();

      if (!session) {
        throw new ApiError("UNAUTHENTICATED", "Authentication required.");
      }

      const required =
        options.requires === undefined
          ? []
          : Array.isArray(options.requires)
            ? options.requires
            : [options.requires];

      if (!required.every((permission) => session.can(permission))) {
        throw new ApiError(
          "FORBIDDEN",
          "You do not have permission to perform this action."
        );
      }

      if (
        options.requiresAny?.length &&
        !options.requiresAny.some((permission) => session.can(permission))
      ) {
        throw new ApiError(
          "FORBIDDEN",
          "You do not have permission to perform this action."
        );
      }

      return await handler(request, context, session);
    } catch (error) {
      return handleRouteError(error);
    }
  };
}
