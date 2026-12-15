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
  buildGeneralLedger,
  type GeneralLedger,
  type GeneralLedgerAccount,
  type GeneralLedgerLineRow,
} from "@/libs/general-ledger";

import { getBookBusinessForOwner, type BookQueryInput } from "./book-query";

export async function getGeneralLedgerByOwner({
  userId,
  businessId,
}: BookQueryInput): Promise<GeneralLedger | null> {
  try {
    const owned = await getBookBusinessForOwner({ userId, businessId });

    if (!owned) {
      return null;
    }

    const { business } = owned;

    const accountRows: GeneralLedgerAccount[] = await db
      .select({
        id: accounts.id,
        code: accounts.code,
        name: accounts.name,
        type: accounts.type,
        normalBalance: accounts.normalBalance,
      })
      .from(accounts)
      .where(eq(accounts.businessId, businessId))
      .orderBy(asc(accounts.code), asc(accounts.id));

    const rows: GeneralLedgerLineRow[] = await db
      .select({
        lineId: journalEntryLines.id,
        accountId: journalEntryLines.accountId,
        accountBusinessId: accounts.businessId,
        journalEntryId: journalEntries.id,
        journalBusinessId: journalEntries.businessId,
        transactionId: transactions.id,
        transactionBusinessId: transactions.businessId,
        transactionDate: transactions.transactionDate,
        description: transactions.description,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
        journalCreatedAt: journalEntries.createdAt,
      })
      .from(accounts)
      .leftJoin(
        journalEntryLines,
        and(
          eq(journalEntryLines.accountId, accounts.id),
          eq(accounts.businessId, businessId),
        ),
      )
      .leftJoin(
        journalEntries,
        and(
          eq(journalEntryLines.journalEntryId, journalEntries.id),
          eq(journalEntries.businessId, businessId),
        ),
      )
      .leftJoin(
        transactions,
        and(
          eq(journalEntries.transactionId, transactions.id),
          eq(transactions.businessId, businessId),
        ),
      )
      .where(eq(accounts.businessId, businessId))
      .orderBy(
        asc(accounts.code),
        asc(transactions.transactionDate),
        asc(journalEntries.createdAt),
        asc(journalEntries.id),
        asc(journalEntryLines.id),
      );

    return buildGeneralLedger({ business, accounts: accountRows, rows });
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to load general ledger", {
      operation: "getGeneralLedgerByOwner",
      cause: error,
    });
  }
}
