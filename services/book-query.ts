import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { businesses } from "@/db/schema";
import { ValidationError } from "@/libs/errors";

export const bookQuerySchema = z.object({
  userId: z.string().min(1, { error: "User ID is required" }),
  businessId: z.string().min(1, { error: "Business ID is required" }),
});

export type BookQueryInput = z.infer<typeof bookQuerySchema>;

export async function getBookBusinessForOwner(input: BookQueryInput) {
  const parsed = bookQuerySchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid book query",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const { userId, businessId } = parsed.data;

  const [business] = await db
    .select({ id: businesses.id, name: businesses.name })
    .from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerId, userId)))
    .limit(1);

  if (!business) {
    return null;
  }

  return { userId, businessId, business };
}
