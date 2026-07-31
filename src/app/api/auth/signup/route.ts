import type { NextRequest } from "next/server";
import { connectDB } from "@/src/lib/mongodb";
import { StaffModel } from "@/src/models/Staff";
import { RegionModel } from "@/src/models/Region";
import { RoleModel } from "@/src/models/Role";
import { ApiError, ok } from "@/src/lib/api/response";
import { withErrorHandling } from "@/src/lib/api/guard";
import { clientIp } from "@/src/lib/api/request";
import { rateLimit } from "@/src/lib/api/rate-limit";
import { hashPassword } from "@/src/lib/auth/password";
import { signSessionToken } from "@/src/lib/auth/token";
import { setSessionCookie } from "@/src/lib/auth/session";
import { permissionsFor } from "@/src/lib/auth/access";
import { signupSchema } from "@/src/lib/validation/auth";
import { recordAudit } from "@/src/lib/audit";

const MAX_SIGNUPS = 5;
const WINDOW_SECONDS = 60 * 60;

/**
 * Public self-registration. Creates an immediately-active, `staff`-level
 * account and logs the user in.
 *
 * Security: access level is fixed to `staff` here — it is never read from the
 * request — so this endpoint cannot be used to mint an admin account. Only an
 * existing admin can grant a higher access level, via `POST /api/staff`.
 */
export const POST = withErrorHandling(async (request: NextRequest) => {
  const ip = clientIp(request);
  const limit = rateLimit(`signup:${ip}`, MAX_SIGNUPS, WINDOW_SECONDS);

  if (!limit.allowed) {
    throw new ApiError(
      "RATE_LIMITED",
      `Too many sign-up attempts. Try again in ${limit.retryAfterSeconds} seconds.`
    );
  }

  const input = signupSchema.parse(await request.json());

  await connectDB();

  const [region, role] = await Promise.all([
    RegionModel.exists({ _id: input.regionId }),
    RoleModel.exists({ _id: input.roleId, isActive: true }),
  ]);

  if (!region) {
    throw new ApiError("VALIDATION_ERROR", "Region not found.");
  }
  if (!role) {
    throw new ApiError("VALIDATION_ERROR", "Role not found or is retired.");
  }

  const clash = await StaffModel.findOne({
    $or: [
      { phone: input.phone },
      ...(input.email ? [{ email: input.email }] : []),
    ],
  })
    .select("_id phone")
    .lean();

  if (clash) {
    const field = clash.phone === input.phone ? "phone number" : "email";
    throw new ApiError(
      "CONFLICT",
      `An account with that ${field} already exists.`
    );
  }

  const staff = await StaffModel.create({
    fullName: input.fullName,
    phone: input.phone,
    email: input.email,
    photoUrl: input.photoUrl,
    regionId: input.regionId,
    roleId: input.roleId,
    department: input.department,
    passwordHash: await hashPassword(input.password),
    accessLevel: "staff", // forced — never from the request
    employmentStatus: "active",
    joinDate: new Date(),
    consentGivenAt: new Date(),
    lastLoginAt: new Date(),
  });

  const token = await signSessionToken({
    staffId: String(staff._id),
    accessLevel: staff.accessLevel,
    regionId: String(staff.regionId),
    tokenVersion: staff.tokenVersion,
  });

  await setSessionCookie(token);

  await recordAudit({
    action: "STAFF_SIGNUP",
    actorId: String(staff._id),
    regionId: String(staff.regionId),
    targetType: "staff",
    targetId: String(staff._id),
    ipAddress: ip,
  });

  return ok(
    {
      staffId: String(staff._id),
      fullName: staff.fullName,
      accessLevel: staff.accessLevel,
      regionId: String(staff.regionId),
      roleId: String(staff.roleId),
      permissions: permissionsFor(staff.accessLevel),
    },
    { status: 201 }
  );
});
