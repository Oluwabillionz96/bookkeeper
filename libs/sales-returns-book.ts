import { AppError } from "@/libs/errors";

import {
  getDateRangeBounds,
  isWithinDateRange,
} from "./date-filter";

export const SALES_RETURNS_BOOK_ACCOUNT_CODES = {
  cash: "1001",
  bank: "1002",
  receivable: "1101",
  salesReturns: "4002",
} as const;

export type SalesReturnsBookReturnType = "cash" | "bank" | "credit";

export type SalesReturnsBookLineRow = {
  transactionId: string;
  transactionDate: Date;
  description: string;
  accountCode: string;
  debit: number;
  credit: number;
};

export type SalesReturnsBookEntry = {
  id: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  amount: number;
  returnType: SalesReturnsBookReturnType;
};

export type SalesReturnsBook = {
  business: {
    id: string;
    name: string;
  };
  entries: SalesReturnsBookEntry[];
};

export type SalesReturnsBookReturnTypeFilter = SalesReturnsBookReturnType | "all";

export type SalesReturnsBookFilters = {
  from: string | null;
  to: string | null;
  returnType: SalesReturnsBookReturnTypeFilter;
};

export type SalesReturnsBookTotals = {
  totalReturns: number;
  cashRefunds: number;
  bankRefunds: number;
  creditAdjustments: number;
};

export function filterSalesReturnsBookEntries(
  entries: SalesReturnsBookEntry[],
  filters: SalesReturnsBookFilters,
) {
  const bounds = getDateRangeBounds(filters);

  return entries.filter((entry) => {
    if (
      filters.returnType !== "all" &&
      entry.returnType !== filters.returnType
    ) {
      return false;
    }

    return isWithinDateRange(entry.transactionDate, bounds);
  });
}

export function getSalesReturnsBookTotals(
  entries: SalesReturnsBookEntry[],
): SalesReturnsBookTotals {
  return entries.reduce<SalesReturnsBookTotals>(
    (totals, entry) => ({
      totalReturns: totals.totalReturns + entry.amount,
      cashRefunds:
        totals.cashRefunds + (entry.returnType === "cash" ? entry.amount : 0),
      bankRefunds:
        totals.bankRefunds + (entry.returnType === "bank" ? entry.amount : 0),
      creditAdjustments:
        totals.creditAdjustments +
        (entry.returnType === "credit" ? entry.amount : 0),
    }),
    {
      totalReturns: 0,
      cashRefunds: 0,
      bankRefunds: 0,
      creditAdjustments: 0,
    },
  );
}

function classifyReturn(
  accountCodes: Set<string>,
): SalesReturnsBookReturnType | null {
  const types: SalesReturnsBookReturnType[] = [];

  if (accountCodes.has(SALES_RETURNS_BOOK_ACCOUNT_CODES.cash)) {
    types.push("cash");
  }

  if (accountCodes.has(SALES_RETURNS_BOOK_ACCOUNT_CODES.bank)) {
    types.push("bank");
  }

  if (accountCodes.has(SALES_RETURNS_BOOK_ACCOUNT_CODES.receivable)) {
    types.push("credit");
  }

  if (types.length === 0) {
    return null;
  }

  if (types.length > 1) {
    throw new AppError(
      "Sales return has conflicting classification accounts",
      { code: "CONFLICTING_SALES_RETURN_CLASSIFICATION" },
    );
  }

  return types[0];
}

function isClassificationAccount(accountCode: string) {
  return (
    accountCode === SALES_RETURNS_BOOK_ACCOUNT_CODES.cash ||
    accountCode === SALES_RETURNS_BOOK_ACCOUNT_CODES.bank ||
    accountCode === SALES_RETURNS_BOOK_ACCOUNT_CODES.receivable
  );
}

function compareLineRows(a: SalesReturnsBookLineRow, b: SalesReturnsBookLineRow) {
  const byDate = a.transactionDate.getTime() - b.transactionDate.getTime();

  if (byDate !== 0) {
    return byDate;
  }

  return a.transactionId.localeCompare(b.transactionId);
}

export function buildSalesReturnsBook({
  business,
  rows,
}: {
  business: SalesReturnsBook["business"];
  rows: SalesReturnsBookLineRow[];
}): SalesReturnsBook {
  const rowsByTransaction = new Map<
    string,
    {
      first: SalesReturnsBookLineRow;
      accountCodes: Set<string>;
      returnAmount: number;
    }
  >();

  for (const row of [...rows].sort(compareLineRows)) {
    const group = rowsByTransaction.get(row.transactionId);

    if (group) {
      if (isClassificationAccount(row.accountCode) && row.credit > 0) {
        group.accountCodes.add(row.accountCode);
      }

      if (row.accountCode === SALES_RETURNS_BOOK_ACCOUNT_CODES.salesReturns) {
        group.returnAmount += row.debit;
      }
    } else {
      rowsByTransaction.set(row.transactionId, {
        first: row,
        accountCodes:
          isClassificationAccount(row.accountCode) && row.credit > 0
            ? new Set([row.accountCode])
            : new Set(),
        returnAmount:
          row.accountCode === SALES_RETURNS_BOOK_ACCOUNT_CODES.salesReturns
            ? row.debit
            : 0,
      });
    }
  }

  const entries: SalesReturnsBookEntry[] = [];

  for (const [transactionId, { first, accountCodes, returnAmount }] of rowsByTransaction) {
    const returnType = classifyReturn(accountCodes);

    if (!returnType) {
      throw new AppError(
        "Sales return has no valid cash, bank, or receivable posting",
        { code: "UNCLASSIFIED_SALES_RETURN" },
      );
    }

    if (returnAmount <= 0) {
      throw new AppError(
        "Sales return has no debit on the sales returns account",
        { code: "SALES_RETURN_AMOUNT_MISSING" },
      );
    }

    entries.push({
      id: transactionId,
      transactionId,
      transactionDate: first.transactionDate,
      description: first.description,
      amount: returnAmount,
      returnType,
    });
  }

  return {
    business,
    entries,
  };
}
