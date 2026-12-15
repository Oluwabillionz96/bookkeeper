import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(1, { error: "Name is required" })
    .max(100, { error: "Name must be at most 100 characters" }),
  email: z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
    z.email({ error: "Enter a valid email address" }),
  ),
  password: z
    .string({ error: "Password is required" })
    .min(8, { error: "Password must be at least 8 characters" })
    .max(128, { error: "Password must be at most 128 characters" })
    .regex(/[a-z]/, { error: "Password must include a lowercase letter" })
    .regex(/[A-Z]/, { error: "Password must include an uppercase letter" })
    .regex(/[0-9]/, { error: "Password must include a number" })
    .regex(/[^A-Za-z0-9]/, { error: "Password must include a symbol" }),
});

export const loginSchema = z.object({
  email: z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
    z.email({ error: "Enter a valid email address" }),
  ),
  password: z.string({ error: "Password is required" }).min(1, {
    error: "Password is required",
  }),
});

export const createBusinessSchema = z.object({
  name: z
    .string({ error: "Business name is required" })
    .trim()
    .min(1, { error: "Business name is required" })
    .max(100, { error: "Business name must be at most 100 characters" }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
