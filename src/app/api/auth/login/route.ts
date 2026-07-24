import type { NextRequest } from "next/server";
import { connectDB } from "@/src/lib/mongodb";
import { StaffModel } from "@/src/models/Staff";
import { ApiError, ok } from "@/src/lib/api/response";
import { withErrorHandling } from "@/src/lib/api/guard";
import { clientIp } from "@/src/lib/api/request";
import { rateLimit, resetRateLimit } from "@/src/lib/api/rate-limit";
import { fakeVerify, verifyPassword } from "@/src/lib/auth/password";
import { signSessionToken } from "@/src/lib/auth/token";
import { setSessionCookie } from "@/src/lib/auth/session";
import { permissionsFor } from "@/src/lib/auth/access";
import { loginSchema } from "@/src/lib/validation/auth";
import { recordAudit } from "@/src/lib/audit";

const MAX_ATTEMPTS = 8;
const WINDOW_SECONDS = 15 * 60;

export const POST = withErrorHandling(async (request: NextRequest) => {
  const ip = clientIp(request);
  const limit = rateLimit(`login:${ip}`, MAX_ATTEMPTS, WINDOW_SECONDS);

  if (!limit.allowed) {
    throw new ApiError(
      "RATE_LIMITED",
      `Too many login attempts. Try again in ${limit.retryAfterSeconds} seconds.`
    );
  }

  const { identifier, password } = loginSchema.parse(await request.json());

  await connectDB();

  const normalized = identifier.toLowerCase();
  const staff = await StaffModel.findOne({
    $or: [{ email: normalized }, { phone: identifier }],
  })
    .select("+passwordHash")
    .exec();

  // A missing account, an account without portal access, and a wrong password
  // all return the same error so the endpoint cannot be used to enumerate staff.
  if (!staff?.passwordHash) {
    await fakeVerify(password);

    await recordAudit({
      action: "STAFF_LOGIN_FAILED",
      metadata: { identifier: normalized, reason: "no_credentials" },
      ipAddress: ip,
    });

    throw new ApiError(
      "INVALID_CREDENTIALS",
      "Incorrect email/phone or password."
    );
  }

  const passwordMatches = await verifyPassword(password, staff.passwordHash);

  if (!passwordMatches) {
    await recordAudit({
      action: "STAFF_LOGIN_FAILED",
      actorId: String(staff._id),
      regionId: String(staff.regionId),
      metadata: { reason: "bad_password" },
      ipAddress: ip,
    });

    throw new ApiError(
      "INVALID_CREDENTIALS",
      "Incorrect email/phone or password."
    );
  }

  if (staff.employmentStatus === "exited") {
    await recordAudit({
      action: "STAFF_LOGIN_FAILED",
      actorId: String(staff._id),
      regionId: String(staff.regionId),
      metadata: { reason: "exited" },
      ipAddress: ip,
    });

    throw new ApiError(
      "FORBIDDEN",
      "This account is no longer active. Contact the EvaSUE national office."
    );
  }

  const token = await signSessionToken({
    staffId: String(staff._id),
    accessLevel: staff.accessLevel,
    regionId: String(staff.regionId),
    tokenVersion: staff.tokenVersion,
  });

  await setSessionCookie(token);
  resetRateLimit(`login:${ip}`);

  staff.lastLoginAt = new Date();
  await staff.save();

  await recordAudit({
    action: "STAFF_LOGIN",
    actorId: String(staff._id),
    regionId: String(staff.regionId),
    ipAddress: ip,
  });

  return ok({
    staffId: String(staff._id),
    fullName: staff.fullName,
    accessLevel: staff.accessLevel,
    regionId: String(staff.regionId),
    roleId: String(staff.roleId),
    permissions: permissionsFor(staff.accessLevel),
  });
});
