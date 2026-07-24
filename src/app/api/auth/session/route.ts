import { ok } from "@/src/lib/api/response";
import { withAuth } from "@/src/lib/api/guard";

/** Returns the current user so the client can render the right portal. */
export const GET = withAuth(async (_request, _context, session) => {
  return ok({
    staffId: session.staffId,
    fullName: session.fullName,
    accessLevel: session.accessLevel,
    regionId: session.regionId,
    roleId: session.roleId,
    permissions: session.permissions,
  });
});
