import { SignJWT, jwtVerify } from "jose";
import { jwtSecret, sessionMaxAge } from "@/src/lib/env";
import { isAccessLevel, type AccessLevel } from "@/src/lib/auth/access";

const ISSUER = "evasue-id-management";
const AUDIENCE = "evasue-portal";
const ALGORITHM = "HS256";

export interface SessionClaims {
  /** Staff `_id`. */
  staffId: string;
  accessLevel: AccessLevel;
  regionId: string;
  /** Must match the staff record, otherwise the token has been invalidated. */
  tokenVersion: number;
}

export async function signSessionToken(claims: SessionClaims): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  return new SignJWT({
    accessLevel: claims.accessLevel,
    regionId: claims.regionId,
    tokenVersion: claims.tokenVersion,
  })
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(claims.staffId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + sessionMaxAge())
    .sign(jwtSecret());
}

/** Returns null for any token that is malformed, expired, or not ours. */
export async function verifySessionToken(
  token: string
): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: [ALGORITHM],
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.regionId !== "string" ||
      typeof payload.tokenVersion !== "number" ||
      !isAccessLevel(payload.accessLevel)
    ) {
      return null;
    }

    return {
      staffId: payload.sub,
      accessLevel: payload.accessLevel,
      regionId: payload.regionId,
      tokenVersion: payload.tokenVersion,
    };
  } catch {
    return null;
  }
}
