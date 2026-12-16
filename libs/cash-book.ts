import type { TransactionType } from "@/libs/transaction-display";

import {
  getDateRangeBounds,
  isWithinDateRange,
} from "./date-filter";

export const CASH_BOOK_ACCOUNT_CODES = {
  cash: "1001",
  bank: "1002",
} as const;

export type CashBookPaymentAccount = keyof typeof CASH_BOOK_ACCOUNT_CODES;

export type CashBookAccountBalances = {
  cash: number;
  bank: number;
};

export type CashBookLineRow = {
  lineId: string;
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  transactionType: TransactionType;
  accountCode: string;
  normalBalance: "debit" | "credit";
  debit: number;
  credit: number;
  journalCreatedAt: Date;
};

export type CashBookEntry = {
  id: string;
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  paymentAccount: CashBookPaymentAccount;
  moneyReceived: number;
  moneyPaid: number;
  runningBalance: number;
};

export type CashBook = {
  business: {
    id: string;
    name: string;
  };
  openingBalance: CashBookAccountBalances;
  closingBalance: CashBookAccountBalances;
  entries: CashBookEntry[];
};

export type CashBookAccountFilter = CashBookPaymentAccount | "all";
export type CashBookMoneyFilter = "all" | "received" | "paid";

export type CashBookFilters = {
  from: string | null;
  to: string | null;
  account: CashBookAccountFilter;
  money: CashBookMoneyFilter;
};

export type CashBookTotals = {
  moneyReceived: number;
  moneyPaid: number;
};

export function filterCashBookEntries(
  entries: CashBookEntry[],
  filters: CashBookFilters,
) {
  const bounds = getDateRangeBounds(filters);

  return entries.filter((entry) => {
    if (
      filters.account !== "all" &&
      entry.paymentAccount !== filters.account
    ) {
      return false;
    }

    if (
      filters.money === "received" &&
      entry.moneyReceived <= 0
    ) {
      return false;
    }

    if (filters.money === "paid" && entry.moneyPaid <= 0) {
      return false;
    }

    return isWithinDateRange(entry.transactionDate, bounds);
  });
}

export function getCashBookTotals(entries: CashBookEntry[]): CashBookTotals {
  return entries.reduce<CashBookTotals>(
    (totals, entry) => ({
      moneyReceived: totals.moneyReceived + entry.moneyReceived,
      moneyPaid: totals.moneyPaid + entry.moneyPaid,
    }),
    { moneyReceived: 0, moneyPaid: 0 },
  );
}

function getPaymentAccount(accountCode: string): CashBookPaymentAccount | null {
  if (accountCode === CASH_BOOK_ACCOUNT_CODES.cash) {
    return "cash";
  }

  if (accountCode === CASH_BOOK_ACCOUNT_CODES.bank) {
    return "bank";
  }

  return null;
}

function compareLineRows(a: CashBookLineRow, b: CashBookLineRow) {
  const byDate = a.transactionDate.getTime() - b.transactionDate.getTime();

  if (byDate !== 0) {
    return byDate;
  }

  const byJournalCreatedAt =
    a.journalCreatedAt.getTime() - b.journalCreatedAt.getTime();

  if (byJournalCreatedAt !== 0) {
    return byJournalCreatedAt;
  }

  const byJournalEntryId = a.journalEntryId.localeCompare(b.journalEntryId);

  if (byJournalEntryId !== 0) {
    return byJournalEntryId;
  }

  return a.lineId.localeCompare(b.lineId);
}

export function buildCashBook({
  business,
  rows,
}: {
  business: CashBook["business"];
  rows: CashBookLineRow[];
}): CashBook {
  const openingBalance: CashBookAccountBalances = { cash: 0, bank: 0 };
  const sortedRows = [...rows].sort(compareLineRows);

  for (const row of sortedRows) {
    const paymentAccount = getPaymentAccount(row.accountCode);

    if (!paymentAccount || row.transactionType !== "opening_balance") {
      continue;
    }

    openingBalance[paymentAccount] +=
      row.normalBalance === "debit"
        ? row.debit - row.credit
        : row.credit - row.debit;
  }

  const balances: CashBookAccountBalances = { ...openingBalance };
  const entries: CashBookEntry[] = [];

  for (const row of sortedRows) {
    const paymentAccount = getPaymentAccount(row.accountCode);

    if (!paymentAccount || row.transactionType === "opening_balance") {
      continue;
    }

    const normalBalanceChange =
      row.normalBalance === "debit"
        ? row.debit - row.credit
        : row.credit - row.debit;

    balances[paymentAccount] += normalBalanceChange;

    entries.push({
      id: row.lineId,
      journalEntryId: row.journalEntryId,
      transactionId: row.transactionId,
      transactionDate: row.transactionDate,
      description: row.description,
      paymentAccount,
      moneyReceived: row.debit,
      moneyPaid: row.credit,
      runningBalance: balances[paymentAccount],
    });
  }

  return {
    business,
    openingBalance,
    closingBalance: { ...balances },
    entries,
  };
}
