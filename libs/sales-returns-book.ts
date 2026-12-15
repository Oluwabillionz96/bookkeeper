import {
  buildReturnBook,
  filterReturnBookEntries,
  getReturnBookTotals,
  type ReturnBookEntry,
  type ReturnBookLineRow,
} from "@/libs/return-book";

export const SALES_RETURNS_BOOK_ACCOUNT_CODES = {
  cash: "1001",
  bank: "1002",
  receivable: "1101",
  salesReturns: "4002",
} as const;

export type SalesReturnsBookReturnType = "cash" | "bank" | "credit";

export type SalesReturnsBookLineRow = ReturnBookLineRow;

export type SalesReturnsBookEntry = ReturnBookEntry<SalesReturnsBookReturnType>;

export type SalesReturnsBook = {
  business: {
    id: string;
    name: string;
  };
  entries: SalesReturnsBookEntry[];
};

export type SalesReturnsBookReturnTypeFilter =
  | SalesReturnsBookReturnType
  | "all";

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

const SALES_RETURNS_BOOK_RETURN_TYPES = ["cash", "bank", "credit"] as const;

const SALES_RETURNS_BOOK_BUILD_CONFIG = {
  amountAccountCode: SALES_RETURNS_BOOK_ACCOUNT_CODES.salesReturns,
  amountSide: "debit",
  classificationSide: "credit",
  classificationAccounts: {
    cash: SALES_RETURNS_BOOK_ACCOUNT_CODES.cash,
    bank: SALES_RETURNS_BOOK_ACCOUNT_CODES.bank,
    credit: SALES_RETURNS_BOOK_ACCOUNT_CODES.receivable,
  },
  errors: {
    unclassified: {
      code: "UNCLASSIFIED_SALES_RETURN",
      message: "Sales return has no valid cash, bank, or receivable posting",
    },
    conflicting: {
      code: "CONFLICTING_SALES_RETURN_CLASSIFICATION",
      message: "Sales return has conflicting classification accounts",
    },
    missingAmount: {
      code: "SALES_RETURN_AMOUNT_MISSING",
      message: "Sales return has no debit on the sales returns account",
    },
  },
} as const;

export function filterSalesReturnsBookEntries(
  entries: SalesReturnsBookEntry[],
  filters: SalesReturnsBookFilters,
) {
  return filterReturnBookEntries(entries, filters);
}

export function getSalesReturnsBookTotals(
  entries: SalesReturnsBookEntry[],
): SalesReturnsBookTotals {
  const totals = getReturnBookTotals(entries, SALES_RETURNS_BOOK_RETURN_TYPES);

  return {
    totalReturns: totals.total,
    cashRefunds: totals.byType.cash,
    bankRefunds: totals.byType.bank,
    creditAdjustments: totals.byType.credit,
  };
}

export function buildSalesReturnsBook({
  business,
  rows,
}: {
  business: SalesReturnsBook["business"];
  rows: SalesReturnsBookLineRow[];
}): SalesReturnsBook {
  return buildReturnBook({
    business,
    rows,
    config: SALES_RETURNS_BOOK_BUILD_CONFIG,
  });
}
