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
import {
  buildCashBook,
  CASH_BOOK_ACCOUNT_CODES,
  type CashBook,
  type CashBookLineRow,
} from "@/libs/cash-book";
import { DBError, isAppError, ValidationError } from "@/libs/errors";

export const cashBookQuerySchema = z.object({
  userId: z.string().min(1, { error: "User ID is required" }),
  businessId: z.string().min(1, { error: "Business ID is required" }),
});

export type CashBookQueryInput = z.infer<typeof cashBookQuerySchema>;

export async function getCashBookByOwner(
  input: CashBookQueryInput,
): Promise<CashBook | null> {
  const parsed = cashBookQuerySchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid cash book query",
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

    const rows: CashBookLineRow[] = await db
      .select({
        lineId: journalEntryLines.id,
        journalEntryId: journalEntries.id,
        transactionId: transactions.id,
        transactionDate: transactions.transactionDate,
        description: transactions.description,
        accountCode: accounts.code,
        normalBalance: accounts.normalBalance,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
        journalCreatedAt: journalEntries.createdAt,
      })
      .from(journalEntryLines)
      .innerJoin(
        journalEntries,
        eq(journalEntryLines.journalEntryId, journalEntries.id),
      )
      .innerJoin(
        transactions,
        eq(journalEntries.transactionId, transactions.id),
      )
      .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
      .where(
        and(
          eq(journalEntries.businessId, businessId),
          eq(accounts.businessId, businessId),
          eq(transactions.businessId, businessId),
          inArray(accounts.code, [
            CASH_BOOK_ACCOUNT_CODES.cash,
            CASH_BOOK_ACCOUNT_CODES.bank,
          ]),
        ),
      )
      .orderBy(
        asc(transactions.transactionDate),
        asc(journalEntries.createdAt),
        asc(journalEntries.id),
        asc(journalEntryLines.id),
      );

    return buildCashBook({ business, rows });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load cash book", {
      operation: "getCashBookByOwner",
      cause: error,
    });
  }
}
