import { cookies } from "next/headers";
import { connectDB } from "@/src/lib/mongodb";
import { StaffModel } from "@/src/models/Staff";
import { isProduction, sessionMaxAge } from "@/src/lib/env";
import { verifySessionToken, type SessionClaims } from "@/src/lib/auth/token";
import {
  hasPermission,
  permissionsFor,
  type AccessLevel,
  type Permission,
} from "@/src/lib/auth/access";

export const SESSION_COOKIE = "evasue_session";

export interface AuthSession {
  staffId: string;
  fullName: string;
  accessLevel: AccessLevel;
  regionId: string;
  roleId: string;
  permissions: readonly Permission[];
  can(permission: Permission): boolean;
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();

  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: sessionMaxAge(),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();

  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

function toSession(
  claims: SessionClaims,
  staff: { _id: unknown; fullName: string; roleId: unknown; regionId: unknown }
): AuthSession {
  const permissions = permissionsFor(claims.accessLevel);

  return {
    staffId: String(staff._id),
    fullName: staff.fullName,
    accessLevel: claims.accessLevel,
    regionId: String(staff.regionId),
    roleId: String(staff.roleId),
    permissions,
    can: (permission) => hasPermission(claims.accessLevel, permission),
  };
}

/**
 * Resolves the current session, or null if the caller is not authenticated.
 *
 * The signed token is verified first (cheap), then the staff record is loaded
 * to confirm the account is still active and the token has not been
 * invalidated by a credential or access-level change. Authorization is always
 * decided here on the server, never from client-supplied data.
 */
export async function getSession(): Promise<AuthSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const claims = await verifySessionToken(token);

  if (!claims) {
    return null;
  }

  await connectDB();

  const staff = await StaffModel.findById(claims.staffId)
    .select("fullName regionId roleId accessLevel tokenVersion employmentStatus")
    .lean();

  if (
    !staff ||
    staff.employmentStatus === "exited" ||
    staff.tokenVersion !== claims.tokenVersion ||
    // Access level changed since the token was issued — force a fresh login
    // rather than honouring stale privileges.
    staff.accessLevel !== claims.accessLevel
  ) {
    return null;
  }

  return toSession(claims, staff);
}
