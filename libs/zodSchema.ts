import { z } from "zod";

import { getPasswordIssue } from "@/libs/password";
import { getBusinessNameIssue, getEmailIssue, getNameIssue } from "@/libs/validation";

export const registerSchema = z.object({
  name: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : value),
    z.string({ error: "Name is required" }).superRefine((value, ctx) => {
      const issue = getNameIssue(value);

      if (issue) {
        ctx.addIssue({ code: "custom", message: issue });
      }
    }),
  ),
  email: z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
    z.string({ error: "Email is required" }).superRefine((value, ctx) => {
      const issue = getEmailIssue(value);

      if (issue) {
        ctx.addIssue({ code: "custom", message: issue });
      }
    }),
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
  name: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() : value),
    z
      .string({ error: "Business name is required" })
      .superRefine((value, ctx) => {
        const issue = getBusinessNameIssue(value);

        if (issue) {
          ctx.addIssue({ code: "custom", message: issue });
        }
      }),
  ),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
