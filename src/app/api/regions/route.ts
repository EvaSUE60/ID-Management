import type { NextRequest } from "next/server";
import { connectDB } from "@/src/lib/mongodb";
import { RegionModel } from "@/src/models/Region";
import { ApiError, ok } from "@/src/lib/api/response";
import { withAuth } from "@/src/lib/api/guard";
import { clientIp } from "@/src/lib/api/request";
import { PERMISSIONS } from "@/src/lib/auth/access";
import { createRegionSchema } from "@/src/lib/validation/catalog";
import { recordAudit } from "@/src/lib/audit";

export const GET = withAuth(
  async () => {
    await connectDB();

    const regions = await RegionModel.find().sort({ name: 1 }).lean();

    return ok(
      regions.map((region) => ({
        id: String(region._id),
        name: region.name,
        code: region.code,
      }))
    );
  },
  { requires: PERMISSIONS.REGION_READ }
);

export const POST = withAuth(
  async (request: NextRequest, _context, session) => {
    const input = createRegionSchema.parse(await request.json());
    const code = input.code.toUpperCase();

    await connectDB();

    if (await RegionModel.exists({ $or: [{ name: input.name }, { code }] })) {
      throw new ApiError(
        "CONFLICT",
        "A region with that name or code already exists."
      );
    }

    const region = await RegionModel.create({ name: input.name, code });

    await recordAudit({
      action: "REGION_CREATED",
      actorId: session.staffId,
      targetType: "region",
      targetId: String(region._id),
      metadata: { name: region.name, code: region.code },
      ipAddress: clientIp(request),
    });

    return ok(
      { id: String(region._id), name: region.name, code: region.code },
      { status: 201 }
    );
  },
  { requires: PERMISSIONS.REGION_WRITE }
);
