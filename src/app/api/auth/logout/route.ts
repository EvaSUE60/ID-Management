import type { NextRequest } from "next/server";
import { connectDB } from "@/src/lib/mongodb";
import { ok } from "@/src/lib/api/response";
import { withAuth } from "@/src/lib/api/guard";
import { clientIp } from "@/src/lib/api/request";
import { clearSessionCookie } from "@/src/lib/auth/session";
import { recordAudit } from "@/src/lib/audit";

export const POST = withAuth(async (request: NextRequest, _context, session) => {
  await clearSessionCookie();

  await connectDB();
  await recordAudit({
    action: "STAFF_LOGOUT",
    actorId: session.staffId,
    regionId: session.regionId,
    ipAddress: clientIp(request),
  });

  return ok({ loggedOut: true });
});
