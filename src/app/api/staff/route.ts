import type { NextRequest } from "next/server";
import { connectDB } from "@/src/lib/mongodb";
import { StaffModel } from "@/src/models/Staff";
import { RegionModel } from "@/src/models/Region";
import { RoleModel } from "@/src/models/Role";
import { ApiError, ok } from "@/src/lib/api/response";
import { withAuth } from "@/src/lib/api/guard";
import { clientIp } from "@/src/lib/api/request";
import { PERMISSIONS } from "@/src/lib/auth/access";
import { hashPassword } from "@/src/lib/auth/password";
import { createStaffSchema } from "@/src/lib/validation/staff";
import { recordAudit } from "@/src/lib/audit";

/**
 * Register a new staff member and provision their portal login (§9.3).
 *
 * Admin-created only — there is no self-signup. Access is gated on
 * `STAFF_CREATE`, held by Admin (HR) and Superadmin. Only a Superadmin may
 * grant the `superadmin` access level, so HR cannot escalate privileges.
 */
export const POST = withAuth(
  async (request: NextRequest, _context, session) => {
    const input = createStaffSchema.parse(await request.json());

    if (
      input.accessLevel === "superadmin" &&
      session.accessLevel !== "superadmin"
    ) {
      throw new ApiError(
        "FORBIDDEN",
        "Only a Superadmin can grant Superadmin access."
      );
    }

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
      .select("_id phone email")
      .lean();

    if (clash) {
      const field = clash.phone === input.phone ? "phone number" : "email";
      throw new ApiError(
        "CONFLICT",
        `A staff member with that ${field} already exists.`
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
      accessLevel: input.accessLevel,
      employmentStatus: input.employmentStatus,
      joinDate: input.joinDate,
      consentGivenAt: new Date(),
    });

    await recordAudit({
      action: "STAFF_CREATED",
      actorId: session.staffId,
      regionId: String(staff.regionId),
      targetType: "staff",
      targetId: String(staff._id),
      metadata: { accessLevel: staff.accessLevel },
      ipAddress: clientIp(request),
    });

    // Never echo the credential or hash back to the client.
    return ok(
      {
        id: String(staff._id),
        fullName: staff.fullName,
        phone: staff.phone,
        email: staff.email ?? null,
        regionId: String(staff.regionId),
        roleId: String(staff.roleId),
        accessLevel: staff.accessLevel,
        employmentStatus: staff.employmentStatus,
      },
      { status: 201 }
    );
  },
  { requires: PERMISSIONS.STAFF_CREATE }
);
