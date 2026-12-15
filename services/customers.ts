import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { businesses, customers, type Customer } from "@/db/schema";
import { createCustomerSchema } from "@/libs/customers";
import {
  AuthError,
  ConflictError,
  DBError,
  ForbiddenError,
  isAppError,
  isUniqueConstraintError,
  ValidationError,
} from "@/libs/errors";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export type CustomerDb = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];

export async function getCustomersByOwner(
  input: BookQueryInput,
): Promise<Customer[] | null> {
  try {
    const owned = await getBookBusinessForOwner(input);

    if (!owned) {
      return null;
    }

    const { businessId } = owned;

    return await db
      .select()
      .from(customers)
      .where(eq(customers.businessId, businessId))
      .orderBy(asc(customers.name), asc(customers.id));
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load customers", {
      operation: "getCustomersByOwner",
      cause: error,
    });
  }
}

export async function createCustomer(
  input: unknown,
  userId: string,
): Promise<Customer> {
  if (!userId) {
    throw new AuthError();
  }

  const parsed = createCustomerSchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid customer input",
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

    const [customer] = await db
      .insert(customers)
      .values({
        businessId: data.businessId,
        name: data.name,
      })
      .returning();

    return customer;
  } catch (error) {
    if (
      error instanceof ValidationError ||
      error instanceof ForbiddenError ||
      error instanceof AuthError
    ) {
      throw error;
    }

    if (isUniqueConstraintError(error)) {
      throw new ConflictError("A customer with this name already exists");
    }

    throw new DBError("Failed to create customer", {
      operation: "createCustomer",
      cause: error,
    });
  }
}

export async function resolveOrCreateCustomerByNameWithinTransaction(
  input: { businessId: string; name: string },
  tx: CustomerDb,
): Promise<Customer> {
  const parsed = createCustomerSchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid customer input",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const data = parsed.data;

  const [existing] = await tx
    .select()
    .from(customers)
    .where(
      and(
        eq(customers.businessId, data.businessId),
        sql`lower(${customers.name}) = lower(${data.name})`,
      ),
    )
    .limit(1);

  if (existing) {
    return existing;
  }

  try {
    const [customer] = await tx
      .insert(customers)
      .values({
        businessId: data.businessId,
        name: data.name,
      })
      .returning();

    return customer;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const [customer] = await tx
        .select()
        .from(customers)
        .where(
          and(
            eq(customers.businessId, data.businessId),
            eq(customers.name, data.name),
          ),
        )
        .limit(1);

      if (customer) {
        return customer;
      }
    }

    throw error;
  }
}
