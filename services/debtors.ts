import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  accounts,
  customers,
  journalEntries,
  journalEntryLines,
  transactions,
} from "@/db/schema";
import {
  buildDebtorsBook,
  DEBTORS_BOOK_ACCOUNT_CODES,
  type DebtorLineRow,
  type DebtorsBook,
} from "@/libs/debtors";
import { DBError, isAppError } from "@/libs/errors";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getDebtorsByOwner(
  input: BookQueryInput,
): Promise<DebtorsBook | null> {
  try {
    const owned = await getBookBusinessForOwner(input);

    if (!owned) {
      return null;
    }

    const { business, businessId } = owned;

    const [rows, controlRows] = await Promise.all([
      db
        .select({
          lineId: journalEntryLines.id,
          journalEntryId: journalEntries.id,
          transactionId: transactions.id,
          transactionDate: transactions.transactionDate,
          description: transactions.description,
          transactionType: transactions.type,
          debit: journalEntryLines.debit,
          credit: journalEntryLines.credit,
          journalCreatedAt: journalEntries.createdAt,
          customerId: transactions.customerId,
          customerName: customers.name,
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
        .leftJoin(
          customers,
          and(
            eq(transactions.customerId, customers.id),
            eq(customers.businessId, businessId),
          ),
        )
        .where(
          and(
            eq(journalEntries.businessId, businessId),
            eq(transactions.businessId, businessId),
            eq(accounts.businessId, businessId),
            eq(accounts.code, DEBTORS_BOOK_ACCOUNT_CODES.receivable),
          ),
        )
        .orderBy(
          asc(transactions.transactionDate),
          asc(journalEntries.createdAt),
          asc(journalEntries.id),
          asc(journalEntryLines.id),
        ),
      db
        .select({
          debit:
            sql<number>`coalesce(sum(${journalEntryLines.debit}), 0)`.mapWith(
              Number,
            ),
          credit:
            sql<number>`coalesce(sum(${journalEntryLines.credit}), 0)`.mapWith(
              Number,
            ),
        })
        .from(journalEntryLines)
        .innerJoin(
          journalEntries,
          eq(journalEntryLines.journalEntryId, journalEntries.id),
        )
        .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
        .where(
          and(
            eq(journalEntries.businessId, businessId),
            eq(accounts.businessId, businessId),
            eq(accounts.code, DEBTORS_BOOK_ACCOUNT_CODES.receivable),
          ),
        ),
    ]);

    const controlRow = controlRows[0];
    const controlAccountBalance =
      (controlRow?.debit ?? 0) - (controlRow?.credit ?? 0);

    return buildDebtorsBook({
      business,
      rows: rows as DebtorLineRow[],
      controlAccountBalance,
    });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load debtors book", {
      operation: "getDebtorsByOwner",
      cause: error,
    });
  }
}
