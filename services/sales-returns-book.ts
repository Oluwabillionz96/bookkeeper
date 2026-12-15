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
  buildSalesReturnsBook,
  SALES_RETURNS_BOOK_ACCOUNT_CODES,
  type SalesReturnsBook,
  type SalesReturnsBookLineRow,
} from "@/libs/sales-returns-book";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getSalesReturnsBookByOwner(
  input: BookQueryInput,
): Promise<SalesReturnsBook | null> {
  try {
    const owned = await getBookBusinessForOwner(input);

    if (!owned) {
      return null;
    }

    const { business, businessId } = owned;

    const rows: SalesReturnsBookLineRow[] = await db
      .select({
        transactionId: transactions.id,
        transactionDate: transactions.transactionDate,
        description: transactions.description,
        accountCode: accounts.code,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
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
          eq(transactions.type, "sales_return"),
          eq(journalEntries.businessId, businessId),
          eq(accounts.businessId, businessId),
          inArray(accounts.code, [
            SALES_RETURNS_BOOK_ACCOUNT_CODES.cash,
            SALES_RETURNS_BOOK_ACCOUNT_CODES.bank,
            SALES_RETURNS_BOOK_ACCOUNT_CODES.receivable,
            SALES_RETURNS_BOOK_ACCOUNT_CODES.salesReturns,
          ]),
        ),
      )
      .orderBy(
        asc(transactions.transactionDate),
        asc(transactions.createdAt),
        asc(transactions.id),
      );

    return buildSalesReturnsBook({ business, rows });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load sales returns book", {
      operation: "getSalesReturnsBookByOwner",
      cause: error,
    });
  }
}
