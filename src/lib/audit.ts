import { Types } from "mongoose";
import { AuditLogModel, type AuditAction } from "@/src/models/AuditLog";

interface AuditEntry {
  action: AuditAction;
  actorId?: string | null;
  regionId?: string | null;
  targetType?: "staff" | "idcard" | "role" | "region";
  targetId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

function toObjectId(value?: string | null): Types.ObjectId | undefined {
  return value && Types.ObjectId.isValid(value)
    ? new Types.ObjectId(value)
    : undefined;
}

/**
 * Writes an audit record. Never throws — an audit failure must not fail the
 * user-facing operation, but it is logged so the gap is visible.
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    await AuditLogModel.create({
      action: entry.action,
      actorId: toObjectId(entry.actorId),
      regionId: toObjectId(entry.regionId),
      targetType: entry.targetType,
      targetId: toObjectId(entry.targetId),
      metadata: entry.metadata,
      ipAddress: entry.ipAddress,
    });
  } catch (error) {
    console.error("Failed to write audit log:", entry.action, error);
  }
}
