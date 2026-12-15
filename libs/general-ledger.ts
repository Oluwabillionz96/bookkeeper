import { AppError } from "@/libs/errors";

import {
  getDateRangeBounds,
  isWithinDateRange,
} from "./date-filter";

export type GeneralLedgerAccountType =
  | "asset"
  | "liability"
  | "equity"
  | "income"
  | "expense";

export type GeneralLedgerAccount = {
  id: string;
  code: string;
  name: string;
  type: GeneralLedgerAccountType;
  normalBalance: "debit" | "credit";
};

export type GeneralLedgerLineRow = {
  lineId: string | null;
  accountId: string | null;
  accountBusinessId: string | null;
  journalEntryId: string | null;
  journalBusinessId: string | null;
  transactionId: string | null;
  transactionBusinessId: string | null;
  transactionDate: Date | null;
  description: string | null;
  debit: number | null;
  credit: number | null;
  journalCreatedAt: Date | null;
};

export type GeneralLedgerEntry = {
  id: string;
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
};

export type GeneralLedgerAccountSection = {
  account: GeneralLedgerAccount;
  entries: GeneralLedgerEntry[];
  totalDebits: number;
  totalCredits: number;
  closingBalance: number;
};

export type GeneralLedger = {
  business: {
    id: string;
    name: string;
  };
  accounts: GeneralLedgerAccountSection[];
};

export type GeneralLedgerFilters = {
  from: string | null;
  to: string | null;
  accountId: string | "all";
  accountType: GeneralLedgerAccountType | "all";
};

export type GeneralLedgerAccountView = {
  account: GeneralLedgerAccount;
  entries: GeneralLedgerEntry[];
  hasAnyActivity: boolean;
  openingBalance: number;
  closingBalance: number;
  periodDebits: number;
  periodCredits: number;
};

type SortableRow = {
  transactionDate: Date;
  journalCreatedAt: Date;
  journalEntryId: string;
  lineId: string;
};

function compareRows(a: SortableRow, b: SortableRow) {
  const byDate = a.transactionDate.getTime() - b.transactionDate.getTime();

  if (byDate !== 0) {
    return byDate;
  }

  const byCreatedAt =
    a.journalCreatedAt.getTime() - b.journalCreatedAt.getTime();

  if (byCreatedAt !== 0) {
    return byCreatedAt;
  }

  const byEntry = a.journalEntryId.localeCompare(b.journalEntryId);

  if (byEntry !== 0) {
    return byEntry;
  }

  return a.lineId.localeCompare(b.lineId);
}

function normalBalanceChange(
  normalBalance: GeneralLedgerAccount["normalBalance"],
  debit: number,
  credit: number,
) {
  return normalBalance === "debit" ? debit - credit : credit - debit;
}

export function buildGeneralLedger({
  business,
  accounts,
  rows,
}: {
  business: GeneralLedger["business"];
  accounts: GeneralLedgerAccount[];
  rows: GeneralLedgerLineRow[];
}): GeneralLedger {
  const businessId = business.id;
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const entriesByAccount = new Map<string, GeneralLedgerEntry[]>();
  const seenLineIds = new Set<string>();

  for (const row of rows) {
    const anchoredToBusiness =
      row.journalBusinessId === businessId ||
      row.accountBusinessId === businessId;

    if (!anchoredToBusiness) {
      continue;
    }

    // An account with no journal lines produces one row with a null line.
    // Skip it. The account stays in the output with zero balances.
    if (!row.lineId) {
      continue;
    }

    if (row.journalBusinessId !== businessId) {
      throw new AppError(
        "Journal line is missing its journal entry for this business",
        { code: "GENERAL_LEDGER_JOURNAL_ENTRY_MISSING" },
      );
    }

    if (
      !row.transactionId ||
      row.transactionBusinessId !== businessId ||
      !row.transactionDate ||
      !row.description
    ) {
      throw new AppError(
        "Journal line is missing its transaction for this business",
        { code: "GENERAL_LEDGER_TRANSACTION_MISSING" },
      );
    }

    if (!row.accountId || row.accountBusinessId !== businessId) {
      throw new AppError(
        "Journal line is missing its account for this business",
        { code: "GENERAL_LEDGER_ACCOUNT_MISSING" },
      );
    }

    if (!accountById.has(row.accountId)) {
      throw new AppError(
        "Journal line is missing its account for this business",
        { code: "GENERAL_LEDGER_ACCOUNT_MISSING" },
      );
    }

    if (
      row.journalBusinessId !== businessId ||
      row.accountBusinessId !== businessId
    ) {
      throw new AppError(
        "Journal line is missing its journal entry or account for this business",
        { code: "GENERAL_LEDGER_LINE_INCOMPLETE" },
      );
    }

    if (row.debit === null || row.credit === null) {
      throw new AppError(
        "Journal line is missing its debit or credit for this account",
        { code: "GENERAL_LEDGER_LINE_INVALID" },
      );
    }

    if (seenLineIds.has(row.lineId)) {
      continue;
    }

    seenLineIds.add(row.lineId);

    const entries = entriesByAccount.get(row.accountId) ?? [];
    entries.push({
      id: row.lineId,
      journalEntryId: row.journalEntryId ?? "",
      transactionId: row.transactionId,
      transactionDate: row.transactionDate,
      description: row.description,
      debit: row.debit,
      credit: row.credit,
      runningBalance: 0,
      journalCreatedAt: row.journalCreatedAt ?? row.transactionDate,
    } as GeneralLedgerEntry & { journalCreatedAt: Date });
    entriesByAccount.set(row.accountId, entries);
  }

  const sections: GeneralLedgerAccountSection[] = accounts.map((account) => {
    const rawEntries = (
      entriesByAccount.get(account.id) ?? []
    ) as (GeneralLedgerEntry & { journalCreatedAt: Date })[];
    const sorted = [...rawEntries].sort((a, b) =>
      compareRows(
        {
          transactionDate: a.transactionDate,
          journalCreatedAt: a.journalCreatedAt,
          journalEntryId: a.journalEntryId,
          lineId: a.id,
        },
        {
          transactionDate: b.transactionDate,
          journalCreatedAt: b.journalCreatedAt,
          journalEntryId: b.journalEntryId,
          lineId: b.id,
        },
      ),
    );

    let balance = 0;
    let totalDebits = 0;
    let totalCredits = 0;

    const entries = sorted.map((entry) => {
      balance += normalBalanceChange(
        account.normalBalance,
        entry.debit,
        entry.credit,
      );
      totalDebits += entry.debit;
      totalCredits += entry.credit;

      return {
        id: entry.id,
        journalEntryId: entry.journalEntryId,
        transactionId: entry.transactionId,
        transactionDate: entry.transactionDate,
        description: entry.description,
        debit: entry.debit,
        credit: entry.credit,
        runningBalance: balance,
      };
    });

    return {
      account,
      entries,
      totalDebits,
      totalCredits,
      closingBalance: balance,
    };
  });

  return { business, accounts: sections };
}

export function getGeneralLedgerAccountViews(
  ledger: GeneralLedger,
  filters: GeneralLedgerFilters,
): GeneralLedgerAccountView[] {
  const bounds = getDateRangeBounds(filters);

  return ledger.accounts
    .filter((section) => {
      if (
        filters.accountId !== "all" &&
        section.account.id !== filters.accountId
      ) {
        return false;
      }

      if (
        filters.accountType !== "all" &&
        section.account.type !== filters.accountType
      ) {
        return false;
      }

      return true;
    })
    .map((section) => {
      let openingBalance = 0;
      let closingBalance = 0;
      let periodDebits = 0;
      let periodCredits = 0;

      for (const entry of section.entries) {
        const time = entry.transactionDate.getTime();
        const change = normalBalanceChange(
          section.account.normalBalance,
          entry.debit,
          entry.credit,
        );

        if (bounds.startTime !== null && time < bounds.startTime) {
          openingBalance += change;
        }

        if (bounds.endTime === null || time <= bounds.endTime) {
          closingBalance += change;
        }

        if (isWithinDateRange(entry.transactionDate, bounds)) {
          periodDebits += entry.debit;
          periodCredits += entry.credit;
        }
      }

      return {
        account: section.account,
        entries: section.entries.filter((entry) =>
          isWithinDateRange(entry.transactionDate, bounds),
        ),
        hasAnyActivity: section.entries.length > 0,
        openingBalance,
        closingBalance,
        periodDebits,
        periodCredits,
      };
    });
}

export function getGeneralLedgerPeriodTotals(
  views: GeneralLedgerAccountView[],
) {
  return views.reduce(
    (totals, view) => ({
      periodDebits: totals.periodDebits + view.periodDebits,
      periodCredits: totals.periodCredits + view.periodCredits,
    }),
    { periodDebits: 0, periodCredits: 0 },
  );
}
