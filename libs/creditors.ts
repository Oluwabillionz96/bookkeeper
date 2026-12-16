import type { TransactionType } from "@/libs/transaction-display";

import { getDateRangeBounds, isWithinDateRange } from "./date-filter";

export const CREDITORS_BOOK_ACCOUNT_CODES = {
  payable: "2001",
} as const;

export const CREDITORS_UNASSIGNED_ACCOUNT_ID = "unassigned";

export type CreditorAccountStatus = "outstanding" | "debit" | "settled";
export type CreditorAccountKind = "supplier" | "unassigned";
export type CreditorEntryKind =
  | "credit_purchase"
  | "payment"
  | "credit_return"
  | "adjustment"
  | "opening_balance";

export type CreditorLineRow = {
  lineId: string;
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  transactionType: TransactionType;
  debit: number;
  credit: number;
  journalCreatedAt: Date;
  supplierId: string | null;
  supplierName: string | null;
};

export type CreditorEntry = {
  id: string;
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  transactionType: TransactionType;
  kind: CreditorEntryKind;
  debit: number;
  credit: number;
  runningBalance: number;
};

export type CreditorAccount = {
  id: string;
  supplierId: string | null;
  name: string;
  kind: CreditorAccountKind;
  entries: CreditorEntry[];
  totalCreditPurchases: number;
  totalPayments: number;
  totalCreditReturns: number;
  totalDebits: number;
  totalCredits: number;
  closingBalance: number;
  lastActivityDate: Date | null;
};

export type CreditorsBook = {
  business: {
    id: string;
    name: string;
  };
  accounts: CreditorAccount[];
  reconciliation: {
    controlAccountCode: string;
    controlAccountBalance: number;
    subledgerBalance: number;
    difference: number;
    isReconciled: boolean;
  };
};

export type CreditorsStatusFilter = CreditorAccountStatus | "all";

export type CreditorsFilters = {
  from: string | null;
  to: string | null;
  supplier: string;
  status: CreditorsStatusFilter;
};

export type CreditorAccountView = {
  account: CreditorAccount;
  entries: CreditorEntry[];
  hasAnyActivity: boolean;
  status: CreditorAccountStatus;
  openingBalance: number;
  closingBalance: number;
  periodDebits: number;
  periodCredits: number;
  periodCreditPurchases: number;
  periodPayments: number;
  periodCreditReturns: number;
  lastActivityDate: Date | null;
};

export type CreditorsTotals = {
  totalPayable: number;
  totalDebitBalances: number;
  periodCreditPurchases: number;
  periodPayments: number;
  periodCreditReturns: number;
  accountsWithBalance: number;
  accountCount: number;
};

type AccountGroup = {
  id: string;
  supplierId: string | null;
  supplierName: string | null;
  rows: CreditorLineRow[];
};

function classifyEntryKind(row: CreditorLineRow): CreditorEntryKind {
  if (row.transactionType === "opening_balance") {
    return "opening_balance";
  }

  if (row.credit > 0) {
    return "credit_purchase";
  }

  if (row.transactionType === "supplier_debt_payment") {
    return "payment";
  }

  if (row.transactionType === "purchase_return") {
    return "credit_return";
  }

  return "adjustment";
}

function compareLineRows(a: CreditorLineRow, b: CreditorLineRow) {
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

function getCreditorAccountStatus(balance: number): CreditorAccountStatus {
  if (balance > 0) {
    return "outstanding";
  }

  if (balance < 0) {
    return "debit";
  }

  return "settled";
}

export function buildCreditorsBook({
  business,
  rows,
  controlAccountBalance,
}: {
  business: CreditorsBook["business"];
  rows: CreditorLineRow[];
  controlAccountBalance: number;
}): CreditorsBook {
  const groups = new Map<string, AccountGroup>();

  for (const row of rows) {
    const accountId = row.supplierId ?? CREDITORS_UNASSIGNED_ACCOUNT_ID;
    const group = groups.get(accountId);

    if (group) {
      group.rows.push(row);
      if (group.supplierName === null && row.supplierName !== null) {
        group.supplierName = row.supplierName;
      }
    } else {
      groups.set(accountId, {
        id: accountId,
        supplierId: row.supplierId,
        supplierName: row.supplierName,
        rows: [row],
      });
    }
  }

  const accounts: CreditorAccount[] = [];

  for (const group of groups.values()) {
    const sortedRows = [...group.rows].sort(compareLineRows);
    let runningBalance = 0;
    let totalDebits = 0;
    let totalCredits = 0;
    let totalCreditPurchases = 0;
    let totalPayments = 0;
    let totalCreditReturns = 0;

    const entries = sortedRows.map<CreditorEntry>((row) => {
      const kind = classifyEntryKind(row);
      runningBalance += row.credit - row.debit;
      totalDebits += row.debit;
      totalCredits += row.credit;

      if (kind === "credit_purchase") {
        totalCreditPurchases += row.credit;
      } else if (kind === "payment") {
        totalPayments += row.debit;
      } else if (kind === "credit_return") {
        totalCreditReturns += row.debit;
      }

      return {
        id: row.lineId,
        journalEntryId: row.journalEntryId,
        transactionId: row.transactionId,
        transactionDate: row.transactionDate,
        description: row.description,
        transactionType: row.transactionType,
        kind,
        debit: row.debit,
        credit: row.credit,
        runningBalance,
      };
    });

    const isSupplier = group.supplierId !== null;
    const lastEntry = entries[entries.length - 1];

    accounts.push({
      id: group.id,
      supplierId: group.supplierId,
      name: isSupplier
        ? (group.supplierName ?? "Unnamed supplier")
        : "Unassigned",
      kind: isSupplier ? "supplier" : "unassigned",
      entries,
      totalCreditPurchases,
      totalPayments,
      totalCreditReturns,
      totalDebits,
      totalCredits,
      closingBalance: totalCredits - totalDebits,
      lastActivityDate: lastEntry?.transactionDate ?? null,
    });
  }

  accounts.sort((a, b) => {
    if (a.kind !== b.kind) {
      return a.kind === "unassigned" ? 1 : -1;
    }

    return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
  });

  const subledgerBalance = accounts.reduce(
    (total, account) => total + account.closingBalance,
    0,
  );
  const difference = controlAccountBalance - subledgerBalance;

  return {
    business,
    accounts,
    reconciliation: {
      controlAccountCode: CREDITORS_BOOK_ACCOUNT_CODES.payable,
      controlAccountBalance,
      subledgerBalance,
      difference,
      isReconciled: difference === 0,
    },
  };
}

export function getCreditorsAccountViews(
  creditors: CreditorsBook,
  filters: CreditorsFilters,
): CreditorAccountView[] {
  const bounds = getDateRangeBounds(filters);

  return creditors.accounts
    .filter(
      (account) =>
        filters.supplier === "all" || filters.supplier === account.id,
    )
    .map((account) => {
      let openingBalance = 0;
      let closingBalance = 0;
      let periodDebits = 0;
      let periodCredits = 0;
      let periodCreditPurchases = 0;
      let periodPayments = 0;
      let periodCreditReturns = 0;

      for (const entry of account.entries) {
        const time = entry.transactionDate.getTime();
        const change = entry.credit - entry.debit;

        if (bounds.startTime !== null && time < bounds.startTime) {
          openingBalance += change;
        }

        if (bounds.endTime === null || time <= bounds.endTime) {
          closingBalance += change;
        }

        if (isWithinDateRange(entry.transactionDate, bounds)) {
          periodDebits += entry.debit;
          periodCredits += entry.credit;

          if (entry.kind === "credit_purchase") {
            periodCreditPurchases += entry.credit;
          } else if (entry.kind === "payment") {
            periodPayments += entry.debit;
          } else if (entry.kind === "credit_return") {
            periodCreditReturns += entry.debit;
          }
        }
      }

      return {
        account,
        entries: account.entries.filter((entry) =>
          isWithinDateRange(entry.transactionDate, bounds),
        ),
        hasAnyActivity: account.entries.length > 0,
        status: getCreditorAccountStatus(closingBalance),
        openingBalance,
        closingBalance,
        periodDebits,
        periodCredits,
        periodCreditPurchases,
        periodPayments,
        periodCreditReturns,
        lastActivityDate: account.lastActivityDate,
      };
    })
    .filter(
      (view) => filters.status === "all" || view.status === filters.status,
    );
}

export function getCreditorsTotals(
  views: CreditorAccountView[],
): CreditorsTotals {
  return views.reduce<CreditorsTotals>(
    (totals, view) => ({
      totalPayable:
        totals.totalPayable + Math.max(view.closingBalance, 0),
      totalDebitBalances:
        totals.totalDebitBalances + Math.max(-view.closingBalance, 0),
      periodCreditPurchases:
        totals.periodCreditPurchases + view.periodCreditPurchases,
      periodPayments: totals.periodPayments + view.periodPayments,
      periodCreditReturns:
        totals.periodCreditReturns + view.periodCreditReturns,
      accountsWithBalance:
        totals.accountsWithBalance + (view.closingBalance > 0 ? 1 : 0),
      accountCount: totals.accountCount + 1,
    }),
    {
      totalPayable: 0,
      totalDebitBalances: 0,
      periodCreditPurchases: 0,
      periodPayments: 0,
      periodCreditReturns: 0,
      accountsWithBalance: 0,
      accountCount: 0,
    },
  );
}

export function getCreditorsSupplierHref(
  businessId: string,
  filters: CreditorsFilters,
  supplier: string,
) {
  const params = new URLSearchParams();

  if (filters.from) {
    params.set("from", filters.from);
  }

  if (filters.to) {
    params.set("to", filters.to);
  }

  if (filters.status !== "all") {
    params.set("status", filters.status);
  }

  if (supplier !== "all") {
    params.set("supplier", supplier);
  }

  const query = params.toString();

  return `/businesses/${businessId}/creditors-book${query ? `?${query}` : ""}`;
}

export function getCreditorStatusLabel(status: CreditorAccountStatus) {
  if (status === "outstanding") {
    return "Outstanding";
  }

  if (status === "debit") {
    return "Debit balance";
  }

  return "Settled";
}

export function getCreditorEntryKindLabel(kind: CreditorEntryKind) {
  if (kind === "credit_purchase") {
    return "Credit purchase";
  }

  if (kind === "payment") {
    return "Payment";
  }

  if (kind === "credit_return") {
    return "Credit return";
  }

  if (kind === "opening_balance") {
    return "Opening balance";
  }

  return "Adjustment";
}
