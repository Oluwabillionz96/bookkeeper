"use server";

import { and, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { businesses, type Transaction } from "@/db/schema";
import {
  AuthError,
  ForbiddenError,
  logError,
  NotFoundError,
  ValidationError,
} from "@/libs/errors";
import { getSession } from "@/libs/session";
import {
  recordTransaction as recordTransactionService,
  recordTransactionSchema,
} from "@/services/transaction";

export type RecordTransactionActionResult =
  | { status: "success"; transaction: Transaction }
  | { status: "unauthenticated" }
  | { status: "forbidden" }
  | { status: "invalid"; fieldErrors: Record<string, string[] | undefined> }
  | { status: "error"; message: string };

export async function recordTransaction(
  input: unknown,
): Promise<RecordTransactionActionResult> {
  try {
    const session = await getSession();

    if (!session) {
      return { status: "unauthenticated" };
    }

    const parsed = recordTransactionSchema.safeParse(input);

    if (!parsed.success) {
      return {
        status: "invalid",
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      };
    }

    const [business] = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(
        and(
          eq(businesses.id, parsed.data.businessId),
          eq(businesses.ownerId, session.userId),
        ),
      )
      .limit(1);

    if (!business) {
      return { status: "forbidden" };
    }

    const { transaction } = await recordTransactionService(
      { ...parsed.data, source: "manual" },
      session.userId,
    );

    updateTag(`business-dashboard:${parsed.data.businessId}`);
    updateTag(`business-transactions:${parsed.data.businessId}`);
    updateTag(`cash-book:${parsed.data.businessId}`);
    updateTag(`sales-book:${parsed.data.businessId}`);
    updateTag(`purchases-book:${parsed.data.businessId}`);
    updateTag(`sales-returns-book:${parsed.data.businessId}`);
    updateTag(`purchases-returns-book:${parsed.data.businessId}`);
    updateTag(`general-journal:${parsed.data.businessId}`);
    updateTag(`general-ledger:${parsed.data.businessId}`);
    updateTag(`trial-balance:${parsed.data.businessId}`);
    updateTag(`income-statement:${parsed.data.businessId}`);
    updateTag(`debtors:${parsed.data.businessId}`);
    updateTag(`creditors:${parsed.data.businessId}`);

    return { status: "success", transaction };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: "invalid", fieldErrors: error.fieldErrors };
    }

    if (error instanceof AuthError) {
      return { status: "unauthenticated" };
    }

    if (error instanceof ForbiddenError) {
      return { status: "forbidden" };
    }

    if (error instanceof NotFoundError) {
      return { status: "error", message: error.message };
    }

    logError("Transaction recording failed", error);
    return {
      status: "error",
      message:
        "The transaction couldn't be saved because of a server error. Please try again.",
    };
  }
}
