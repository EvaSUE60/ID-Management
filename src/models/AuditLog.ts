import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const AUDIT_ACTIONS = [
  "STAFF_LOGIN",
  "STAFF_LOGIN_FAILED",
  "STAFF_LOGOUT",
  "STAFF_SIGNUP",
  "STAFF_CREATED",
  "STAFF_UPDATED",
  "STAFF_DEACTIVATED",
  "ID_ISSUED",
  "ID_RENEWED",
  "ID_REVOKED",
  "ROLE_CREATED",
  "ROLE_UPDATED",
  "REGION_CREATED",
  "REGION_UPDATED",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

const auditLogSchema = new Schema(
  {
    /** Null for failed logins, where no actor could be established. */
    actorId: { type: Schema.Types.ObjectId, ref: "Staff" },
    regionId: { type: Schema.Types.ObjectId, ref: "Region" },
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    targetType: { type: String, enum: ["staff", "idcard", "role", "region"] },
    targetId: { type: Schema.Types.ObjectId },
    metadata: { type: Schema.Types.Mixed },
    ipAddress: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ regionId: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });

export type AuditLog = InferSchemaType<typeof auditLogSchema>;

export const AuditLogModel: Model<AuditLog> =
  (models.AuditLog as Model<AuditLog>) ??
  model<AuditLog>("AuditLog", auditLogSchema);
