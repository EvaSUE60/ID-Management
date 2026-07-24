import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Admin-managed catalog of *job* roles shown on the ID card (Campus Staff,
 * Regional Coordinator, ...). These carry no system permissions — see
 * `src/lib/auth/access.ts` for access levels.
 */
const roleSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, trim: true },
    /** Retires a role without deleting it, so historical cards stay intact. */
    isActive: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type Role = InferSchemaType<typeof roleSchema>;

export const RoleModel: Model<Role> =
  (models.Role as Model<Role>) ?? model<Role>("Role", roleSchema);
