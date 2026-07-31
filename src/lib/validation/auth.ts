import { z } from "zod";

/** Staff log in with either their email address or their phone number. */
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Email or phone number is required.")
    .max(120),
  password: z.string().min(1, "Password is required.").max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters long.")
  .max(200, "Password must be at most 200 characters long.");

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: passwordSchema,
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

const objectId = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, "Must be a valid id.");

/**
 * Public self-registration payload.
 *
 * Deliberately does NOT accept `accessLevel` or `employmentStatus` — the
 * signup route always creates a `staff`-level, active account. Letting a
 * caller pick their own access level would be a privilege-escalation hole.
 */
export const signupSchema = z.object({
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
  photoUrl: z.url().trim().max(500).optional(),
  /** Must be true — consent to store photo and personal data (§5, §12). */
  consentGiven: z.literal(true, {
    message: "Staff consent is required at registration.",
  }),
});

export type SignupInput = z.infer<typeof signupSchema>;
