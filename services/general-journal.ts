import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import {
  accounts,
  journalEntries,
  journalEntryLines,
  transactions,
} from "@/db/schema";
import { DBError, isAppError } from "@/libs/errors";
import {
  buildGeneralJournal,
  type GeneralJournal,
  type GeneralJournalLineRow,
} from "@/libs/general-journal";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getGeneralJournalByOwner({
  userId,
  businessId,
}: BookQueryInput): Promise<GeneralJournal | null> {
  try {
    const owned = await getBookBusinessForOwner({ userId, businessId });

    if (!owned) {
      return null;
    }

    const { business } = owned;

    const rows: GeneralJournalLineRow[] = await db
      .select({
        journalEntryId: journalEntries.id,
        transactionId: transactions.id,
        transactionDate: transactions.transactionDate,
        description: transactions.description,
        transactionType: transactions.type,
        transactionCreatedAt: transactions.createdAt,
        lineId: journalEntryLines.id,
        accountCode: accounts.code,
        accountName: accounts.name,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
        lineCreatedAt: journalEntryLines.createdAt,
      })
      .from(journalEntries)
      .leftJoin(
        transactions,
        and(
          eq(journalEntries.transactionId, transactions.id),
          eq(transactions.businessId, businessId),
        ),
      )
      .leftJoin(
        journalEntryLines,
        eq(journalEntryLines.journalEntryId, journalEntries.id),
      )
      .leftJoin(
        accounts,
        and(
          eq(journalEntryLines.accountId, accounts.id),
          eq(accounts.businessId, businessId),
        ),
      )
      .where(eq(journalEntries.businessId, businessId))
      .orderBy(
        asc(transactions.transactionDate),
        asc(transactions.createdAt),
        asc(transactions.id),
        asc(journalEntryLines.createdAt),
        asc(journalEntryLines.id),
      );

    return buildGeneralJournal({ business, rows });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load general journal", {
      operation: "getGeneralJournalByOwner",
      cause: error,
    });
  }
}
