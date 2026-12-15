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
  buildPurchasesReturnsBook,
  PURCHASES_RETURNS_BOOK_ACCOUNT_CODES,
  type PurchasesReturnsBook,
  type PurchasesReturnsBookLineRow,
} from "@/libs/purchases-returns-book";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getPurchasesReturnsBookByOwner(
  input: BookQueryInput,
): Promise<PurchasesReturnsBook | null> {
  try {
    const owned = await getBookBusinessForOwner(input);

    if (!owned) {
      return null;
    }

    const { business, businessId } = owned;

    const rows: PurchasesReturnsBookLineRow[] = await db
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
          eq(transactions.type, "purchase_return"),
          eq(journalEntries.businessId, businessId),
          eq(accounts.businessId, businessId),
          inArray(accounts.code, [
            PURCHASES_RETURNS_BOOK_ACCOUNT_CODES.cash,
            PURCHASES_RETURNS_BOOK_ACCOUNT_CODES.bank,
            PURCHASES_RETURNS_BOOK_ACCOUNT_CODES.payable,
            PURCHASES_RETURNS_BOOK_ACCOUNT_CODES.purchaseReturns,
          ]),
        ),
      )
      .orderBy(
        asc(transactions.transactionDate),
        asc(transactions.createdAt),
        asc(transactions.id),
      );

    return buildPurchasesReturnsBook({ business, rows });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load purchases returns book", {
      operation: "getPurchasesReturnsBookByOwner",
      cause: error,
    });
  }
}
