import { AppError } from "@/libs/errors";
import type { TransactionType } from "@/libs/transaction-display";

import { getDateRangeBounds, isWithinDateRange } from "./date-filter";

export type GeneralJournalLine = {
  id: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
};

export type GeneralJournalEntry = {
  id: string;
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  transactionType: TransactionType;
  lines: GeneralJournalLine[];
};

export type GeneralJournalLineRow = {
  journalEntryId: string | null;
  transactionId: string | null;
  transactionDate: Date | null;
  description: string | null;
  transactionType: TransactionType | null;
  transactionCreatedAt?: Date | null;
  lineId: string | null;
  accountCode: string | null;
  accountName: string | null;
  debit: number | null;
  credit: number | null;
  lineCreatedAt?: Date | null;
};

export type GeneralJournal = {
  business: {
    id: string;
    name: string;
  };
  entries: GeneralJournalEntry[];
};

export type GeneralJournalTransactionTypeFilter = TransactionType | "all";

export type GeneralJournalFilters = {
  from: string | null;
  to: string | null;
  transactionType: GeneralJournalTransactionTypeFilter;
};

export type GeneralJournalTotals = {
  totalDebits: number;
  totalCredits: number;
};

type EntryGroup = {
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  transactionCreatedAt: Date | null;
  description: string;
  transactionType: TransactionType;
  lines: { line: GeneralJournalLine; createdAt: Date | null }[];
  seenLineIds: Set<string>;
};

function compareEntries(a: EntryGroup, b: EntryGroup) {
  const byDate =
    a.transactionDate.getTime() - b.transactionDate.getTime();

  if (byDate !== 0) {
    return byDate;
  }

  const byCreatedAt =
    (a.transactionCreatedAt?.getTime() ?? 0) -
    (b.transactionCreatedAt?.getTime() ?? 0);

  if (byCreatedAt !== 0) {
    return byCreatedAt;
  }

  return a.transactionId.localeCompare(b.transactionId);
}

function compareLines(
  a: { line: GeneralJournalLine; createdAt: Date | null },
  b: { line: GeneralJournalLine; createdAt: Date | null },
) {
  const aIsDebit = a.line.debit > 0 ? 0 : 1;
  const bIsDebit = b.line.debit > 0 ? 0 : 1;

  if (aIsDebit !== bIsDebit) {
    return aIsDebit - bIsDebit;
  }

  const byCreatedAt =
    (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0);

  if (byCreatedAt !== 0) {
    return byCreatedAt;
  }

  return a.line.id.localeCompare(b.line.id);
}

export function buildGeneralJournal({
  business,
  rows,
}: {
  business: GeneralJournal["business"];
  rows: GeneralJournalLineRow[];
}): GeneralJournal {
  const groups = new Map<string, EntryGroup>();

  for (const row of rows) {
    if (!row.journalEntryId) {
      throw new AppError("Journal entry is missing its journal entry record", {
        code: "GENERAL_JOURNAL_ENTRY_MISSING",
      });
    }

    if (
      !row.transactionId ||
      !row.transactionDate ||
      !row.description ||
      !row.transactionType
    ) {
      throw new AppError("Journal entry is missing its transaction", {
        code: "GENERAL_JOURNAL_TRANSACTION_MISSING",
      });
    }

    let group = groups.get(row.journalEntryId);

    if (!group) {
      group = {
        journalEntryId: row.journalEntryId,
        transactionId: row.transactionId,
        transactionDate: row.transactionDate,
        transactionCreatedAt: row.transactionCreatedAt ?? null,
        description: row.description,
        transactionType: row.transactionType,
        lines: [],
        seenLineIds: new Set<string>(),
      };
      groups.set(row.journalEntryId, group);
    } else if (
      group.transactionId !== row.transactionId ||
      group.transactionDate.getTime() !== row.transactionDate.getTime() ||
      group.description !== row.description ||
      group.transactionType !== row.transactionType
    ) {
      throw new AppError(
        "Journal entry lines belong to different transactions",
        {
          code: "GENERAL_JOURNAL_TRANSACTION_INCONSISTENT",
        },
      );
    }

    if (!row.lineId) {
      continue;
    }

    if (!row.accountCode || !row.accountName) {
      throw new AppError("Journal entry line is missing its account", {
        code: "GENERAL_JOURNAL_ACCOUNT_MISSING",
      });
    }

    if (row.debit === null || row.credit === null) {
      throw new AppError("Journal entry line is missing its debit or credit", {
        code: "GENERAL_JOURNAL_LINE_INVALID",
      });
    }

    if (group.seenLineIds.has(row.lineId)) {
      continue;
    }

    group.seenLineIds.add(row.lineId);
    group.lines.push({
      line: {
        id: row.lineId,
        accountCode: row.accountCode,
        accountName: row.accountName,
        debit: row.debit,
        credit: row.credit,
      },
      createdAt: row.lineCreatedAt ?? null,
    });
  }

  const entries: GeneralJournalEntry[] = [];

  for (const group of [...groups.values()].sort(compareEntries)) {
    if (group.lines.length === 0) {
      throw new AppError("Journal entry has no journal lines", {
        code: "GENERAL_JOURNAL_LINES_MISSING",
      });
    }

    const lines = [...group.lines].sort(compareLines).map((item) => item.line);
    const totalDebits = lines.reduce((total, line) => total + line.debit, 0);
    const totalCredits = lines.reduce(
      (total, line) => total + line.credit,
      0,
    );

    if (totalDebits !== totalCredits) {
      throw new AppError(
        "Journal entry is unbalanced: total debits do not equal total credits",
        {
          code: "GENERAL_JOURNAL_ENTRY_UNBALANCED",
        },
      );
    }

    entries.push({
      id: group.journalEntryId,
      journalEntryId: group.journalEntryId,
      transactionId: group.transactionId,
      transactionDate: group.transactionDate,
      description: group.description,
      transactionType: group.transactionType,
      lines,
    });
  }

  return { business, entries };
}

export function filterGeneralJournalEntries(
  entries: GeneralJournalEntry[],
  filters: GeneralJournalFilters,
) {
  const bounds = getDateRangeBounds(filters);

  return entries.filter((entry) => {
    if (
      filters.transactionType !== "all" &&
      entry.transactionType !== filters.transactionType
    ) {
      return false;
    }

    return isWithinDateRange(entry.transactionDate, bounds);
  });
}

export function getGeneralJournalTotals(
  entries: GeneralJournalEntry[],
): GeneralJournalTotals {
  let totalDebits = 0;
  let totalCredits = 0;

  for (const entry of entries) {
    for (const line of entry.lines) {
      totalDebits += line.debit;
      totalCredits += line.credit;
    }
  }

  return { totalDebits, totalCredits };
}
