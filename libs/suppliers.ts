import { z } from "zod";

import type { Supplier } from "@/db/schema";

export type SupplierOption = Pick<Supplier, "id" | "name">;

export const supplierNameSchema = z
  .string()
  .trim()
  .min(1, { error: "Supplier name is required" })
  .max(120, { error: "Supplier name is too long" });

export const createSupplierSchema = z.object({
  businessId: z.string().min(1, { error: "Business ID is required" }),
  name: supplierNameSchema,
});

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
