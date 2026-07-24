import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/src/lib/auth/session";
import { verifySessionToken } from "@/src/lib/auth/token";
import type { AccessLevel } from "@/src/lib/auth/access";

/**
 * Optimistic auth check for portal pages.
 *
 * This only redirects unauthenticated or obviously-wrong-portal traffic so
 * users are not shown a shell they cannot use. It is NOT the authorization
 * boundary — every API route re-verifies the session against the database via
 * `withAuth`, and page data loading must do the same.
 */

const LOGIN_PATH = "/login";

const PORTAL_ACCESS: Array<{ prefix: string; allow: readonly AccessLevel[] }> = [
  { prefix: "/admin", allow: ["superadmin", "admin_hr"] },
  { prefix: "/portal", allow: ["superadmin", "admin_hr", "staff", "verifier"] },
  { prefix: "/verify", allow: ["superadmin", "admin_hr", "verifier"] },
];

function landingPathFor(accessLevel: AccessLevel): string {
  switch (accessLevel) {
    case "superadmin":
    case "admin_hr":
      return "/admin";
    case "verifier":
      return "/verify";
    default:
      return "/portal";
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const claims = token ? await verifySessionToken(token) : null;

  if (pathname === LOGIN_PATH) {
    // Already signed in — send them to their own portal instead.
    return claims
      ? NextResponse.redirect(
          new URL(landingPathFor(claims.accessLevel), request.url)
        )
      : NextResponse.next();
  }

  const portal = PORTAL_ACCESS.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!portal) {
    return NextResponse.next();
  }

  if (!claims) {
    const loginUrl = new URL(LOGIN_PATH, request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);

    return NextResponse.redirect(loginUrl);
  }

  if (!portal.allow.includes(claims.accessLevel)) {
    return NextResponse.redirect(
      new URL(landingPathFor(claims.accessLevel), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/admin/:path*", "/portal/:path*", "/verify/:path*"],
};
