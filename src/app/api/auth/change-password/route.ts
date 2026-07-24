import type { NextRequest } from "next/server";
import { connectDB } from "@/src/lib/mongodb";
import { StaffModel } from "@/src/models/Staff";
import { ApiError, ok } from "@/src/lib/api/response";
import { withAuth } from "@/src/lib/api/guard";
import { hashPassword, verifyPassword } from "@/src/lib/auth/password";
import { clearSessionCookie } from "@/src/lib/auth/session";
import { changePasswordSchema } from "@/src/lib/validation/auth";

export const POST = withAuth(
  async (request: NextRequest, _context, session) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(
      await request.json()
    );

    await connectDB();

    const staff = await StaffModel.findById(session.staffId)
      .select("+passwordHash")
      .exec();

    if (!staff?.passwordHash) {
      throw new ApiError("NOT_FOUND", "Staff account not found.");
    }

    if (!(await verifyPassword(currentPassword, staff.passwordHash))) {
      throw new ApiError(
        "INVALID_CREDENTIALS",
        "Your current password is incorrect."
      );
    }

    staff.passwordHash = await hashPassword(newPassword);
    // Invalidates every session issued before this change, including this one.
    staff.tokenVersion += 1;
    await staff.save();

    await clearSessionCookie();

    return ok({ passwordChanged: true, reauthenticationRequired: true });
  }
);
