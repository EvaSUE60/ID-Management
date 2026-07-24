import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { ACCESS_LEVELS } from "@/src/lib/auth/access";

export const EMPLOYMENT_STATUSES = ["active", "on_leave", "exited"] as const;
export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];

/**
 * The single staff registry. This system is staff-only, so this collection
 * doubles as the user table for portal login.
 */
const staffSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: {
      type: String,
      required: false,
      lowercase: true,
      trim: true,
      // Sparse so staff without an email address do not collide on `null`.
      index: { unique: true, sparse: true },
    },
    photoUrl: { type: String },
    regionId: { type: Schema.Types.ObjectId, ref: "Region", required: true },
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
    department: { type: String, trim: true },

    // Never returned by default — every read must opt in explicitly.
    passwordHash: { type: String, select: false },
    accessLevel: {
      type: String,
      enum: ACCESS_LEVELS,
      default: "staff",
      required: true,
    },
    /**
     * Bumped whenever credentials or access change, which immediately
     * invalidates every session token issued before the change.
     */
    tokenVersion: { type: Number, default: 0, required: true },
    lastLoginAt: { type: Date },

    employmentStatus: {
      type: String,
      enum: EMPLOYMENT_STATUSES,
      default: "active",
      required: true,
    },
    joinDate: { type: Date },
    /** Consent to store photo and personal data, captured at registration. */
    consentGivenAt: { type: Date },
  },
  { timestamps: true }
);

staffSchema.index({ regionId: 1, employmentStatus: 1 });

export type Staff = InferSchemaType<typeof staffSchema>;

export const StaffModel: Model<Staff> =
  (models.Staff as Model<Staff>) ?? model<Staff>("Staff", staffSchema);
