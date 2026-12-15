import {
  buildReturnBook,
  filterReturnBookEntries,
  getReturnBookTotals,
  type ReturnBookEntry,
  type ReturnBookLineRow,
} from "@/libs/return-book";

export const PURCHASES_RETURNS_BOOK_ACCOUNT_CODES = {
  cash: "1001",
  bank: "1002",
  payable: "2001",
  purchaseReturns: "5002",
} as const;

export type PurchasesReturnsBookReturnType = "cash" | "bank" | "supplier";

export type PurchasesReturnsBookLineRow = ReturnBookLineRow;

export type PurchasesReturnsBookEntry = ReturnBookEntry<PurchasesReturnsBookReturnType>;

export type PurchasesReturnsBook = {
  business: {
    id: string;
    name: string;
  };
  entries: PurchasesReturnsBookEntry[];
};

export type PurchasesReturnsBookReturnTypeFilter =
  | PurchasesReturnsBookReturnType
  | "all";

export type PurchasesReturnsBookFilters = {
  from: string | null;
  to: string | null;
  returnType: PurchasesReturnsBookReturnTypeFilter;
};

export type PurchasesReturnsBookTotals = {
  totalReturns: number;
  cashRefunds: number;
  bankRefunds: number;
  supplierCredits: number;
};

const PURCHASES_RETURNS_BOOK_RETURN_TYPES = [
  "cash",
  "bank",
  "supplier",
] as const;

const PURCHASES_RETURNS_BOOK_BUILD_CONFIG = {
  amountAccountCode: PURCHASES_RETURNS_BOOK_ACCOUNT_CODES.purchaseReturns,
  amountSide: "credit",
  classificationSide: "debit",
  classificationAccounts: {
    cash: PURCHASES_RETURNS_BOOK_ACCOUNT_CODES.cash,
    bank: PURCHASES_RETURNS_BOOK_ACCOUNT_CODES.bank,
    supplier: PURCHASES_RETURNS_BOOK_ACCOUNT_CODES.payable,
  },
  errors: {
    unclassified: {
      code: "UNCLASSIFIED_PURCHASE_RETURN",
      message:
        "Purchase return has no valid cash, bank, or payable posting",
    },
    conflicting: {
      code: "CONFLICTING_PURCHASE_RETURN_CLASSIFICATION",
      message: "Purchase return has conflicting classification accounts",
    },
    missingAmount: {
      code: "PURCHASE_RETURN_AMOUNT_MISSING",
      message:
        "Purchase return has no credit on the purchase returns account",
    },
  },
} as const;

export function filterPurchasesReturnsBookEntries(
  entries: PurchasesReturnsBookEntry[],
  filters: PurchasesReturnsBookFilters,
) {
  return filterReturnBookEntries(entries, filters);
}

export function getPurchasesReturnsBookTotals(
  entries: PurchasesReturnsBookEntry[],
): PurchasesReturnsBookTotals {
  const totals = getReturnBookTotals(
    entries,
    PURCHASES_RETURNS_BOOK_RETURN_TYPES,
  );

  return {
    totalReturns: totals.total,
    cashRefunds: totals.byType.cash,
    bankRefunds: totals.byType.bank,
    supplierCredits: totals.byType.supplier,
  };
}

export function buildPurchasesReturnsBook({
  business,
  rows,
}: {
  business: PurchasesReturnsBook["business"];
  rows: PurchasesReturnsBookLineRow[];
}): PurchasesReturnsBook {
  return buildReturnBook({
    business,
    rows,
    config: PURCHASES_RETURNS_BOOK_BUILD_CONFIG,
  });
}
