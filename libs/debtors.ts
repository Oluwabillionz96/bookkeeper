import type { TransactionType } from "@/libs/transaction-display";

import { getDateRangeBounds, isWithinDateRange } from "./date-filter";

export const DEBTORS_BOOK_ACCOUNT_CODES = {
  receivable: "1101",
} as const;

export const DEBTORS_UNASSIGNED_ACCOUNT_ID = "unassigned";

export type DebtorAccountStatus = "outstanding" | "settled" | "credit";
export type DebtorAccountKind = "customer" | "unassigned";
export type DebtorEntryKind =
  | "credit_sale"
  | "repayment"
  | "credit_return"
  | "adjustment"
  | "opening_balance";

export type DebtorLineRow = {
  lineId: string;
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  transactionType: TransactionType;
  debit: number;
  credit: number;
  journalCreatedAt: Date;
  customerId: string | null;
  customerName: string | null;
};

export type DebtorEntry = {
  id: string;
  journalEntryId: string;
  transactionId: string;
  transactionDate: Date;
  description: string;
  transactionType: TransactionType;
  kind: DebtorEntryKind;
  debit: number;
  credit: number;
  runningBalance: number;
};

export type DebtorAccount = {
  id: string;
  customerId: string | null;
  name: string;
  kind: DebtorAccountKind;
  entries: DebtorEntry[];
  totalCreditSales: number;
  totalRepayments: number;
  totalCreditReturns: number;
  totalDebits: number;
  totalCredits: number;
  closingBalance: number;
  lastActivityDate: Date | null;
};

export type DebtorsBook = {
  business: {
    id: string;
    name: string;
  };
  accounts: DebtorAccount[];
  reconciliation: {
    controlAccountCode: string;
    controlAccountBalance: number;
    subledgerBalance: number;
    difference: number;
    isReconciled: boolean;
  };
};

export type DebtorsStatusFilter = DebtorAccountStatus | "all";

export type DebtorsFilters = {
  from: string | null;
  to: string | null;
  customer: string;
  status: DebtorsStatusFilter;
};

export type DebtorAccountView = {
  account: DebtorAccount;
  entries: DebtorEntry[];
  hasAnyActivity: boolean;
  status: DebtorAccountStatus;
  openingBalance: number;
  closingBalance: number;
  periodDebits: number;
  periodCredits: number;
  periodCreditSales: number;
  periodRepayments: number;
  periodCreditReturns: number;
  lastActivityDate: Date | null;
};

export type DebtorsTotals = {
  totalOutstanding: number;
  totalCreditBalances: number;
  periodCreditSales: number;
  periodRepayments: number;
  periodCreditReturns: number;
  accountsWithBalance: number;
  accountCount: number;
};

type AccountGroup = {
  id: string;
  customerId: string | null;
  customerName: string | null;
  rows: DebtorLineRow[];
};

function classifyEntryKind(row: DebtorLineRow): DebtorEntryKind {
  if (row.transactionType === "opening_balance") {
    return "opening_balance";
  }

  if (row.debit > 0) {
    return "credit_sale";
  }

  if (row.transactionType === "customer_debt_repayment") {
    return "repayment";
  }

  if (row.transactionType === "sales_return") {
    return "credit_return";
  }

  return "adjustment";
}

function compareLineRows(a: DebtorLineRow, b: DebtorLineRow) {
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

function getDebtorAccountStatus(balance: number): DebtorAccountStatus {
  if (balance > 0) {
    return "outstanding";
  }

  if (balance < 0) {
    return "credit";
  }

  return "settled";
}

export function buildDebtorsBook({
  business,
  rows,
  controlAccountBalance,
}: {
  business: DebtorsBook["business"];
  rows: DebtorLineRow[];
  controlAccountBalance: number;
}): DebtorsBook {
  const groups = new Map<string, AccountGroup>();

  for (const row of rows) {
    const accountId = row.customerId ?? DEBTORS_UNASSIGNED_ACCOUNT_ID;
    const group = groups.get(accountId);

    if (group) {
      group.rows.push(row);
      if (group.customerName === null && row.customerName !== null) {
        group.customerName = row.customerName;
      }
    } else {
      groups.set(accountId, {
        id: accountId,
        customerId: row.customerId,
        customerName: row.customerName,
        rows: [row],
      });
    }
  }

  const accounts: DebtorAccount[] = [];

  for (const group of groups.values()) {
    const sortedRows = [...group.rows].sort(compareLineRows);
    let runningBalance = 0;
    let totalDebits = 0;
    let totalCredits = 0;
    let totalCreditSales = 0;
    let totalRepayments = 0;
    let totalCreditReturns = 0;

    const entries = sortedRows.map<DebtorEntry>((row) => {
      const kind = classifyEntryKind(row);
      const change = row.debit - row.credit;
      runningBalance += change;
      totalDebits += row.debit;
      totalCredits += row.credit;

      if (kind === "credit_sale") {
        totalCreditSales += row.debit;
      } else if (kind === "repayment") {
        totalRepayments += row.credit;
      } else if (kind === "credit_return") {
        totalCreditReturns += row.credit;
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

    const isCustomer = group.customerId !== null;
    const lastEntry = entries[entries.length - 1];

    accounts.push({
      id: group.id,
      customerId: group.customerId,
      name: isCustomer
        ? (group.customerName ?? "Unnamed customer")
        : "Unassigned",
      kind: isCustomer ? "customer" : "unassigned",
      entries,
      totalCreditSales,
      totalRepayments,
      totalCreditReturns,
      totalDebits,
      totalCredits,
      closingBalance: totalDebits - totalCredits,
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
      controlAccountCode: DEBTORS_BOOK_ACCOUNT_CODES.receivable,
      controlAccountBalance,
      subledgerBalance,
      difference,
      isReconciled: difference === 0,
    },
  };
}

export function getDebtorsAccountViews(
  debtors: DebtorsBook,
  filters: DebtorsFilters,
): DebtorAccountView[] {
  const bounds = getDateRangeBounds(filters);

  return debtors.accounts
    .filter(
      (account) =>
        filters.customer === "all" || filters.customer === account.id,
    )
    .map((account) => {
      let openingBalance = 0;
      let closingBalance = 0;
      let periodDebits = 0;
      let periodCredits = 0;
      let periodCreditSales = 0;
      let periodRepayments = 0;
      let periodCreditReturns = 0;

      for (const entry of account.entries) {
        const time = entry.transactionDate.getTime();
        const change = entry.debit - entry.credit;

        if (bounds.startTime !== null && time < bounds.startTime) {
          openingBalance += change;
        }

        if (bounds.endTime === null || time <= bounds.endTime) {
          closingBalance += change;
        }

        if (isWithinDateRange(entry.transactionDate, bounds)) {
          periodDebits += entry.debit;
          periodCredits += entry.credit;

          if (entry.kind === "credit_sale") {
            periodCreditSales += entry.debit;
          } else if (entry.kind === "repayment") {
            periodRepayments += entry.credit;
          } else if (entry.kind === "credit_return") {
            periodCreditReturns += entry.credit;
          }
        }
      }

      return {
        account,
        entries: account.entries.filter((entry) =>
          isWithinDateRange(entry.transactionDate, bounds),
        ),
        hasAnyActivity: account.entries.length > 0,
        status: getDebtorAccountStatus(closingBalance),
        openingBalance,
        closingBalance,
        periodDebits,
        periodCredits,
        periodCreditSales,
        periodRepayments,
        periodCreditReturns,
        lastActivityDate: account.lastActivityDate,
      };
    })
    .filter(
      (view) => filters.status === "all" || view.status === filters.status,
    );
}

export function getDebtorsTotals(views: DebtorAccountView[]): DebtorsTotals {
  return views.reduce<DebtorsTotals>(
    (totals, view) => ({
      totalOutstanding:
        totals.totalOutstanding + Math.max(view.closingBalance, 0),
      totalCreditBalances:
        totals.totalCreditBalances + Math.max(-view.closingBalance, 0),
      periodCreditSales: totals.periodCreditSales + view.periodCreditSales,
      periodRepayments: totals.periodRepayments + view.periodRepayments,
      periodCreditReturns:
        totals.periodCreditReturns + view.periodCreditReturns,
      accountsWithBalance:
        totals.accountsWithBalance + (view.closingBalance > 0 ? 1 : 0),
      accountCount: totals.accountCount + 1,
    }),
    {
      totalOutstanding: 0,
      totalCreditBalances: 0,
      periodCreditSales: 0,
      periodRepayments: 0,
      periodCreditReturns: 0,
      accountsWithBalance: 0,
      accountCount: 0,
    },
  );
}

export function getDebtorsCustomerHref(
  businessId: string,
  filters: DebtorsFilters,
  customer: string,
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

  if (customer !== "all") {
    params.set("customer", customer);
  }

  const query = params.toString();

  return `/businesses/${businessId}/debtors-book${query ? `?${query}` : ""}`;
}

export function getDebtorStatusLabel(status: DebtorAccountStatus) {
  if (status === "outstanding") {
    return "Outstanding";
  }

  if (status === "credit") {
    return "Credit balance";
  }

  return "Settled";
}

export function getDebtorEntryKindLabel(kind: DebtorEntryKind) {
  if (kind === "credit_sale") {
    return "Credit sale";
  }

  if (kind === "repayment") {
    return "Repayment";
  }

  if (kind === "credit_return") {
    return "Credit return";
  }

  if (kind === "opening_balance") {
    return "Opening balance";
  }

  return "Adjustment";
}
