import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { businesses, suppliers, type Supplier } from "@/db/schema";
import {
  AuthError,
  ConflictError,
  DBError,
  ForbiddenError,
  isAppError,
  isUniqueConstraintError,
  ValidationError,
} from "@/libs/errors";
import { createSupplierSchema } from "@/libs/suppliers";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export type SupplierDb = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

export async function getSuppliersByOwner(
  input: BookQueryInput,
): Promise<Supplier[] | null> {
  try {
    const owned = await getBookBusinessForOwner(input);

    if (!owned) {
      return null;
    }

    const { businessId } = owned;

    return await db
      .select()
      .from(suppliers)
      .where(eq(suppliers.businessId, businessId))
      .orderBy(asc(suppliers.name), asc(suppliers.id));
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load suppliers", {
      operation: "getSuppliersByOwner",
      cause: error,
    });
  }
}

export async function createSupplier(
  input: unknown,
  userId: string,
): Promise<Supplier> {
  if (!userId) {
    throw new AuthError();
  }

  const parsed = createSupplierSchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid supplier input",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const data = parsed.data;

  try {
    const [business] = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(
        and(
          eq(businesses.id, data.businessId),
          eq(businesses.ownerId, userId),
        ),
      )
      .limit(1);

    if (!business) {
      throw new ForbiddenError("Business not found or access denied");
    }

    const [supplier] = await db
      .insert(suppliers)
      .values({
        businessId: data.businessId,
        name: data.name,
      })
      .returning();

    return supplier;
  } catch (error) {
    if (
      error instanceof ValidationError ||
      error instanceof ForbiddenError ||
      error instanceof AuthError
    ) {
      throw error;
    }

    if (isUniqueConstraintError(error)) {
      throw new ConflictError("A supplier with this name already exists");
    }

    throw new DBError("Failed to create supplier", {
      operation: "createSupplier",
      cause: error,
    });
  }
}

export async function resolveOrCreateSupplierByNameWithinTransaction(
  input: { businessId: string; name: string },
  tx: SupplierDb,
): Promise<Supplier> {
  const parsed = createSupplierSchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid supplier input",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const data = parsed.data;

  const [existing] = await tx
    .select()
    .from(suppliers)
    .where(
      and(
        eq(suppliers.businessId, data.businessId),
        sql`lower(${suppliers.name}) = lower(${data.name})`,
      ),
    )
    .limit(1);

  if (existing) {
    return existing;
  }

  try {
    const [supplier] = await tx
      .insert(suppliers)
      .values({
        businessId: data.businessId,
        name: data.name,
      })
      .returning();

    return supplier;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const [supplier] = await tx
        .select()
        .from(suppliers)
        .where(
          and(
            eq(suppliers.businessId, data.businessId),
            eq(suppliers.name, data.name),
          ),
        )
        .limit(1);

      if (supplier) {
        return supplier;
      }
    }

    throw error;
  }
}
