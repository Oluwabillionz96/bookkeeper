import {
  getDateRangeBounds,
  isWithinDateRange,
} from "./date-filter";

export const SALES_BOOK_ACCOUNT_CODES = {
  cash: "1001",
  bank: "1002",
  receivable: "1101",
} as const;

export type SalesBookSaleType = "cash" | "credit";

export type SalesBookLineRow = {
  transactionId: string;
  transactionDate: Date;
  description: string;
  amount: number;
  accountCode: string;
};

export type SalesBookEntry = {
  id: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  amount: number;
  saleType: SalesBookSaleType;
};

export type SalesBook = {
  business: {
    id: string;
    name: string;
  };
  entries: SalesBookEntry[];
};

export type SalesBookSaleTypeFilter = SalesBookSaleType | "all";

export type SalesBookFilters = {
  from: string | null;
  to: string | null;
  saleType: SalesBookSaleTypeFilter;
};

export type SalesBookTotals = {
  totalSales: number;
  cashSales: number;
  creditSales: number;
};

export function filterSalesBookEntries(
  entries: SalesBookEntry[],
  filters: SalesBookFilters,
) {
  const bounds = getDateRangeBounds(filters);

  return entries.filter((entry) => {
    if (filters.saleType !== "all" && entry.saleType !== filters.saleType) {
      return false;
    }

    return isWithinDateRange(entry.transactionDate, bounds);
  });
}

export function getSalesBookTotals(
  entries: SalesBookEntry[],
): SalesBookTotals {
  return entries.reduce<SalesBookTotals>(
    (totals, entry) => ({
      totalSales: totals.totalSales + entry.amount,
      cashSales:
        totals.cashSales + (entry.saleType === "cash" ? entry.amount : 0),
      creditSales:
        totals.creditSales + (entry.saleType === "credit" ? entry.amount : 0),
    }),
    { totalSales: 0, cashSales: 0, creditSales: 0 },
  );
}

function classifySale(accountCodes: Set<string>): SalesBookSaleType | null {
  if (
    accountCodes.has(SALES_BOOK_ACCOUNT_CODES.cash) ||
    accountCodes.has(SALES_BOOK_ACCOUNT_CODES.bank)
  ) {
    return "cash";
  }

  if (accountCodes.has(SALES_BOOK_ACCOUNT_CODES.receivable)) {
    return "credit";
  }

  return null;
}

function compareLineRows(a: SalesBookLineRow, b: SalesBookLineRow) {
  const byDate = a.transactionDate.getTime() - b.transactionDate.getTime();

  if (byDate !== 0) {
    return byDate;
  }

  return a.transactionId.localeCompare(b.transactionId);
}

export function buildSalesBook({
  business,
  rows,
}: {
  business: SalesBook["business"];
  rows: SalesBookLineRow[];
}): SalesBook {
  const rowsByTransaction = new Map<
    string,
    { first: SalesBookLineRow; accountCodes: Set<string> }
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

  const entries: SalesBookEntry[] = [];

  for (const [transactionId, { first, accountCodes }] of rowsByTransaction) {
    const saleType = classifySale(accountCodes);

    if (!saleType) {
      continue;
    }

    entries.push({
      id: transactionId,
      transactionId,
      transactionDate: first.transactionDate,
      description: first.description,
      amount: first.amount,
      saleType,
    });
  }

  return {
    business,
    entries,
  };
}
