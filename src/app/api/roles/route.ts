import type { NextRequest } from "next/server";
import { connectDB } from "@/src/lib/mongodb";
import { RoleModel } from "@/src/models/Role";
import { ApiError, ok } from "@/src/lib/api/response";
import { withAuth } from "@/src/lib/api/guard";
import { clientIp } from "@/src/lib/api/request";
import { PERMISSIONS } from "@/src/lib/auth/access";
import { createRoleSchema } from "@/src/lib/validation/catalog";
import { recordAudit } from "@/src/lib/audit";

export const GET = withAuth(
  async (request: NextRequest) => {
    await connectDB();

    // Retired roles stay readable for historical records, but are hidden
    // unless explicitly requested.
    const includeInactive =
      request.nextUrl.searchParams.get("includeInactive") === "true";

    const roles = await RoleModel.find(includeInactive ? {} : { isActive: true })
      .sort({ category: 1, name: 1 })
      .lean();

    return ok(
      roles.map((role) => ({
        id: String(role._id),
        name: role.name,
        category: role.category,
        isActive: role.isActive,
      }))
    );
  },
  { requires: PERMISSIONS.ROLE_READ }
);

export const POST = withAuth(
  async (request: NextRequest, _context, session) => {
    const input = createRoleSchema.parse(await request.json());

    await connectDB();

    if (await RoleModel.exists({ name: input.name })) {
      throw new ApiError("CONFLICT", "A role with that name already exists.");
    }

    const role = await RoleModel.create({ ...input, isActive: true });

    await recordAudit({
      action: "ROLE_CREATED",
      actorId: session.staffId,
      targetType: "role",
      targetId: String(role._id),
      metadata: { name: role.name, category: role.category },
      ipAddress: clientIp(request),
    });

    return ok(
      {
        id: String(role._id),
        name: role.name,
        category: role.category,
        isActive: role.isActive,
      },
      { status: 201 }
    );
  },
  { requires: PERMISSIONS.ROLE_WRITE }
);
