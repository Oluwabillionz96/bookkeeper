import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  accounts,
  journalEntries,
  journalEntryLines,
  suppliers,
  transactions,
} from "@/db/schema";
import {
  buildCreditorsBook,
  CREDITORS_BOOK_ACCOUNT_CODES,
  type CreditorLineRow,
  type CreditorsBook,
} from "@/libs/creditors";
import { DBError, isAppError } from "@/libs/errors";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getCreditorsByOwner(
  input: BookQueryInput,
): Promise<CreditorsBook | null> {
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
          supplierId: transactions.supplierId,
          supplierName: suppliers.name,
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
          suppliers,
          and(
            eq(transactions.supplierId, suppliers.id),
            eq(suppliers.businessId, businessId),
          ),
        )
        .where(
          and(
            eq(journalEntries.businessId, businessId),
            eq(transactions.businessId, businessId),
            eq(accounts.businessId, businessId),
            eq(accounts.code, CREDITORS_BOOK_ACCOUNT_CODES.payable),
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
            eq(accounts.code, CREDITORS_BOOK_ACCOUNT_CODES.payable),
          ),
        ),
    ]);

    const controlRow = controlRows[0];
    const controlAccountBalance =
      (controlRow?.credit ?? 0) - (controlRow?.debit ?? 0);

    return buildCreditorsBook({
      business,
      rows: rows as CreditorLineRow[],
      controlAccountBalance,
    });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load creditors book", {
      operation: "getCreditorsByOwner",
      cause: error,
    });
  }
}
