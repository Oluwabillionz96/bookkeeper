import { and, asc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import {
  accounts,
  journalEntries,
  journalEntryLines,
  transactions,
} from "@/db/schema";
import { DBError, isAppError } from "@/libs/errors";
import {
  buildSalesBook,
  SALES_BOOK_ACCOUNT_CODES,
  type SalesBook,
  type SalesBookLineRow,
} from "@/libs/sales-book";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getSalesBookByOwner(
  input: BookQueryInput,
): Promise<SalesBook | null> {
  try {
    const owned = await getBookBusinessForOwner(input);

    if (!owned) {
      return null;
    }

    const { business, businessId } = owned;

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
