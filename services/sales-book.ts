import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import {
  accounts,
  businesses,
  journalEntries,
  journalEntryLines,
  transactions,
} from "@/db/schema";
import { DBError, isAppError, ValidationError } from "@/libs/errors";
import {
  buildSalesBook,
  SALES_BOOK_ACCOUNT_CODES,
  type SalesBook,
  type SalesBookLineRow,
} from "@/libs/sales-book";

export const salesBookQuerySchema = z.object({
  userId: z.string().min(1, { error: "User ID is required" }),
  businessId: z.string().min(1, { error: "Business ID is required" }),
});

export type SalesBookQueryInput = z.infer<typeof salesBookQuerySchema>;

export async function getSalesBookByOwner(
  input: SalesBookQueryInput,
): Promise<SalesBook | null> {
  const parsed = salesBookQuerySchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid sales book query",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  const { userId, businessId } = parsed.data;

  try {
    const [business] = await db
      .select({ id: businesses.id, name: businesses.name })
      .from(businesses)
      .where(
        and(eq(businesses.id, businessId), eq(businesses.ownerId, userId)),
      )
      .limit(1);

    if (!business) {
      return null;
    }

    const rows: SalesBookLineRow[] = await db
      .select({
        transactionId: transactions.id,
        transactionDate: transactions.transactionDate,
        description: transactions.description,
        amount: transactions.amount,
        accountCode: accounts.code,
      })
      .from(transactions)
      .innerJoin(
        journalEntries,
        eq(journalEntries.transactionId, transactions.id),
      )
      .innerJoin(
        journalEntryLines,
        eq(journalEntryLines.journalEntryId, journalEntries.id),
      )
      .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
      .where(
        and(
          eq(transactions.businessId, businessId),
          eq(transactions.type, "sale"),
          eq(journalEntries.businessId, businessId),
          eq(accounts.businessId, businessId),
          inArray(accounts.code, [
            SALES_BOOK_ACCOUNT_CODES.cash,
            SALES_BOOK_ACCOUNT_CODES.bank,
            SALES_BOOK_ACCOUNT_CODES.receivable,
          ]),
        ),
      )
      .orderBy(
        asc(transactions.transactionDate),
        asc(transactions.createdAt),
        asc(transactions.id),
      );

    return buildSalesBook({ business, rows });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load sales book", {
      operation: "getSalesBookByOwner",
      cause: error,
    });
  }
}
