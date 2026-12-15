import { z } from "zod";

import { getPasswordIssue } from "@/libs/password";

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
    .superRefine((value, ctx) => {
      const issue = getPasswordIssue(value);

      if (issue) {
        ctx.addIssue({ code: "custom", message: issue });
      }
    }),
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
