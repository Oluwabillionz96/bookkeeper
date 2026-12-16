import { and, asc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import {
  accounts,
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
import { DBError, isAppError } from "@/libs/errors";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getCashBookByOwner(
  input: BookQueryInput,
): Promise<CashBook | null> {
  try {
    const owned = await getBookBusinessForOwner(input);

    if (!owned) {
      return null;
    }

    const { business, businessId } = owned;

    const rows: CashBookLineRow[] = await db
      .select({
        lineId: journalEntryLines.id,
        journalEntryId: journalEntries.id,
        transactionId: transactions.id,
        transactionDate: transactions.transactionDate,
        description: transactions.description,
        transactionType: transactions.type,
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
