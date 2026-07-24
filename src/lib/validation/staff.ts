import { z } from "zod";
import { ACCESS_LEVELS } from "@/src/lib/auth/access";
import { EMPLOYMENT_STATUSES } from "@/src/models/Staff";
import { passwordSchema } from "@/src/lib/validation/auth";

const objectId = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, "Must be a valid id.");

/**
 * Payload an admin submits to register a new staff member and provision their
 * portal login. Phone is required and unique (it is the primary login handle);
 * email is optional.
 */
export const createStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^\+?[0-9]+$/, "Phone may only contain digits and an optional +."),
  email: z.email().trim().toLowerCase().max(120).optional(),
  regionId: objectId,
  roleId: objectId,
  department: z.string().trim().max(80).optional(),
  password: passwordSchema,
  accessLevel: z.enum(ACCESS_LEVELS).default("staff"),
  employmentStatus: z.enum(EMPLOYMENT_STATUSES).default("active"),
  photoUrl: z.url().trim().max(500).optional(),
  joinDate: z.coerce.date().optional(),
  /** Must be true — consent to store photo and personal data (§5, §12). */
  consentGiven: z.literal(true, {
    message: "Staff consent is required at registration.",
  }),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
