import { AppError } from "@/libs/errors";

import {
  getDateRangeBounds,
  isWithinDateRange,
} from "./date-filter";

export const PURCHASES_BOOK_ACCOUNT_CODES = {
  cash: "1001",
  bank: "1002",
  payable: "2001",
  purchases: "5001",
} as const;

export type PurchasesBookPurchaseType = "cash" | "credit";

export type PurchasesBookLineRow = {
  transactionId: string;
  transactionDate: Date;
  description: string;
  amount: number;
  accountCode: string;
};

export type PurchasesBookEntry = {
  id: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  amount: number;
  purchaseType: PurchasesBookPurchaseType;
};

export type PurchasesBook = {
  business: {
    id: string;
    name: string;
  };
  entries: PurchasesBookEntry[];
};

export type PurchasesBookPurchaseTypeFilter =
  | PurchasesBookPurchaseType
  | "all";

export type PurchasesBookFilters = {
  from: string | null;
  to: string | null;
  purchaseType: PurchasesBookPurchaseTypeFilter;
};

export type PurchasesBookTotals = {
  totalPurchases: number;
  cashPurchases: number;
  creditPurchases: number;
};

export function filterPurchasesBookEntries(
  entries: PurchasesBookEntry[],
  filters: PurchasesBookFilters,
) {
  const bounds = getDateRangeBounds(filters);

  return entries.filter((entry) => {
    if (
      filters.purchaseType !== "all" &&
      entry.purchaseType !== filters.purchaseType
    ) {
      return false;
    }

    return isWithinDateRange(entry.transactionDate, bounds);
  });
}

export function getPurchasesBookTotals(
  entries: PurchasesBookEntry[],
): PurchasesBookTotals {
  return entries.reduce<PurchasesBookTotals>(
    (totals, entry) => ({
      totalPurchases: totals.totalPurchases + entry.amount,
      cashPurchases:
        totals.cashPurchases + (entry.purchaseType === "cash" ? entry.amount : 0),
      creditPurchases:
        totals.creditPurchases +
        (entry.purchaseType === "credit" ? entry.amount : 0),
    }),
    { totalPurchases: 0, cashPurchases: 0, creditPurchases: 0 },
  );
}

function classifyPurchase(
  accountCodes: Set<string>,
): PurchasesBookPurchaseType | null {
  if (
    accountCodes.has(PURCHASES_BOOK_ACCOUNT_CODES.cash) ||
    accountCodes.has(PURCHASES_BOOK_ACCOUNT_CODES.bank)
  ) {
    return "cash";
  }

  if (accountCodes.has(PURCHASES_BOOK_ACCOUNT_CODES.payable)) {
    return "credit";
  }

  return null;
}

function compareLineRows(a: PurchasesBookLineRow, b: PurchasesBookLineRow) {
  const byDate = a.transactionDate.getTime() - b.transactionDate.getTime();

  if (byDate !== 0) {
    return byDate;
  }

  return a.transactionId.localeCompare(b.transactionId);
}

export function buildPurchasesBook({
  business,
  rows,
}: {
  business: PurchasesBook["business"];
  rows: PurchasesBookLineRow[];
}): PurchasesBook {
  const rowsByTransaction = new Map<
    string,
    { first: PurchasesBookLineRow; accountCodes: Set<string> }
  >();

  for (const row of [...rows].sort(compareLineRows)) {
    const group = rowsByTransaction.get(row.transactionId);

    if (group) {
      group.accountCodes.add(row.accountCode);
    } else {
      rowsByTransaction.set(row.transactionId, {
        first: row,
        accountCodes: new Set([row.accountCode]),
      });
    }
  }

  const entries: PurchasesBookEntry[] = [];

  for (const [transactionId, { first, accountCodes }] of rowsByTransaction) {
    const purchaseType = classifyPurchase(accountCodes);

    if (!purchaseType) {
      throw new AppError("Purchase has no valid cash or credit posting", {
        code: "UNCLASSIFIED_PURCHASE",
      });
    }

    entries.push({
      id: transactionId,
      transactionId,
      transactionDate: first.transactionDate,
      description: first.description,
      amount: first.amount,
      purchaseType,
    });
  }

  return {
    business,
    entries,
  };
}
