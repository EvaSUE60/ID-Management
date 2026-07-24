import { z } from "zod";

export const createRegionSchema = z.object({
  name: z.string().trim().min(2).max(60),
  code: z
    .string()
    .trim()
    .min(2)
    .max(6)
    .regex(/^[A-Za-z0-9]+$/, "Code may only contain letters and numbers."),
});

export const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(60),
});

export type CreateRegionInput = z.infer<typeof createRegionSchema>;
export type CreateRoleInput = z.infer<typeof createRoleSchema>;
