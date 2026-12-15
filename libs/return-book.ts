import { AppError } from "@/libs/errors";

import { getDateRangeBounds, isWithinDateRange } from "./date-filter";

export type ReturnBookSide = "debit" | "credit";

export type ReturnBookLineRow = {
  transactionId: string;
  transactionDate: Date;
  description: string;
  accountCode: string;
  debit: number;
  credit: number;
};

export type ReturnBookEntry<T extends string> = {
  id: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  amount: number;
  returnType: T;
};

export type ReturnBookFilters<T extends string> = {
  from: string | null;
  to: string | null;
  returnType: T | "all";
};

export type ReturnBookTotals<T extends string> = {
  total: number;
  byType: Record<T, number>;
};

export type ReturnBookError = {
  code: string;
  message: string;
};

export type ReturnBookBuildConfig<T extends string> = {
  amountAccountCode: string;
  amountSide: ReturnBookSide;
  classificationAccounts: Record<T, string>;
  classificationSide: ReturnBookSide;
  errors: {
    unclassified: ReturnBookError;
    conflicting: ReturnBookError;
    missingAmount: ReturnBookError;
  };
};

export function filterReturnBookEntries<T extends string>(
  entries: ReturnBookEntry<T>[],
  filters: ReturnBookFilters<T>,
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

export function getReturnBookTotals<T extends string>(
  entries: ReturnBookEntry<T>[],
  returnTypes: readonly T[],
): ReturnBookTotals<T> {
  const byType = Object.fromEntries(
    returnTypes.map((returnType) => [returnType, 0]),
  ) as Record<T, number>;
  let total = 0;

  for (const entry of entries) {
    total += entry.amount;
    byType[entry.returnType] += entry.amount;
  }

  return { total, byType };
}

function getSideValue(row: ReturnBookLineRow, side: ReturnBookSide) {
  return side === "debit" ? row.debit : row.credit;
}

export function buildReturnBook<T extends string>({
  business,
  rows,
  config,
}: {
  business: { id: string; name: string };
  rows: ReturnBookLineRow[];
  config: ReturnBookBuildConfig<T>;
}): { business: { id: string; name: string }; entries: ReturnBookEntry<T>[] } {
  const typeByAccount = new Map<string, T>();

  for (const [returnType, accountCode] of Object.entries(
    config.classificationAccounts,
  ) as [T, string][]) {
    typeByAccount.set(accountCode, returnType);
  }

  const rowsByTransaction = new Map<
    string,
    { first: ReturnBookLineRow; returnTypes: Set<T>; amount: number }
  >();

  for (const row of rows) {
    let group = rowsByTransaction.get(row.transactionId);

    if (!group) {
      group = { first: row, returnTypes: new Set<T>(), amount: 0 };
      rowsByTransaction.set(row.transactionId, group);
    }

    const classificationType = typeByAccount.get(row.accountCode);

    if (
      classificationType &&
      getSideValue(row, config.classificationSide) > 0
    ) {
      group.returnTypes.add(classificationType);
    }

    if (row.accountCode === config.amountAccountCode) {
      group.amount += getSideValue(row, config.amountSide);
    }
  }

  const entries: ReturnBookEntry<T>[] = [];

  for (const [transactionId, group] of rowsByTransaction) {
    if (group.returnTypes.size === 0) {
      throw new AppError(config.errors.unclassified.message, {
        code: config.errors.unclassified.code,
      });
    }

    if (group.returnTypes.size > 1) {
      throw new AppError(config.errors.conflicting.message, {
        code: config.errors.conflicting.code,
      });
    }

    if (group.amount <= 0) {
      throw new AppError(config.errors.missingAmount.message, {
        code: config.errors.missingAmount.code,
      });
    }

    const [returnType] = group.returnTypes;

    entries.push({
      id: transactionId,
      transactionId,
      transactionDate: group.first.transactionDate,
      description: group.first.description,
      amount: group.amount,
      returnType: returnType as T,
    });
  }

  return { business, entries };
}
