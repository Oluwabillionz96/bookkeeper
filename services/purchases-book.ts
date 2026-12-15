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
  buildPurchasesBook,
  PURCHASES_BOOK_ACCOUNT_CODES,
  type PurchasesBook,
  type PurchasesBookLineRow,
} from "@/libs/purchases-book";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getPurchasesBookByOwner(
  input: BookQueryInput,
): Promise<PurchasesBook | null> {
  try {
    const owned = await getBookBusinessForOwner(input);

    if (!owned) {
      return null;
    }

    const { business, businessId } = owned;

    const rows: PurchasesBookLineRow[] = await db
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
          eq(transactions.type, "purchase"),
          eq(journalEntries.businessId, businessId),
          eq(accounts.businessId, businessId),
          inArray(accounts.code, [
            PURCHASES_BOOK_ACCOUNT_CODES.cash,
            PURCHASES_BOOK_ACCOUNT_CODES.bank,
            PURCHASES_BOOK_ACCOUNT_CODES.payable,
            PURCHASES_BOOK_ACCOUNT_CODES.purchases,
          ]),
        ),
      )
      .orderBy(
        asc(transactions.transactionDate),
        asc(transactions.createdAt),
        asc(transactions.id),
      );

    return buildPurchasesBook({ business, rows });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load purchases book", {
      operation: "getPurchasesBookByOwner",
      cause: error,
    });
  }
}
