import { z } from "zod";

import type { Customer } from "@/db/schema";

export type CustomerOption = Pick<Customer, "id" | "name">;

export const customerNameSchema = z
  .string()
  .trim()
  .min(1, { error: "Customer name is required" })
  .max(120, { error: "Customer name is too long" });

export const createCustomerSchema = z.object({
  businessId: z.string().min(1, { error: "Business ID is required" }),
  name: customerNameSchema,
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
