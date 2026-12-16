import { getTodayBusinessDateInput, parseBusinessDate } from "@/libs/business-date";
import { ValidationError } from "@/libs/errors";
import {
  getGeneralLedgerAccountViews,
  type GeneralLedger,
} from "@/libs/general-ledger";

export const INCOME_STATEMENT_ACCOUNT_CODES = {
  salesRevenue: "4001",
  salesReturns: "4002",
  purchases: "5001",
  purchaseReturns: "5002",
  businessExpenses: "5101",
} as const;

export type IncomeStatementFilters = {
  from: string | null;
  to: string | null;
};

export type IncomeStatementPeriod =
  | { ok: true; from: string; to: string }
  | {
      ok: false;
      message: string;
      fieldErrors: { from: string[]; to: string[] };
    };

export type IncomeStatementLine = {
  accountId: string;
  code: string;
  name: string;
  amount: number;
};

export type IncomeStatement = {
  business: {
    id: string;
    name: string;
  };
  from: string;
  to: string;
  salesRevenue: number;
  salesReturns: number;
  netRevenue: number;
  otherRevenueLines: IncomeStatementLine[];
  otherRevenueTotal: number;
  totalRevenue: number;
  businessExpenses: number;
  otherExpenseLines: IncomeStatementLine[];
  otherExpensesTotal: number;
  totalExpenses: number;
  purchases: number;
  purchaseReturns: number;
  netPurchases: number;
  preliminaryResult: number;
  hasTransactions: boolean;
  hasEntriesInPeriod: boolean;
  hasReportActivity: boolean;
  totalAccounts: number;
};

function sumLines(lines: IncomeStatementLine[]) {
  let total = 0;

  for (const line of lines) {
    total += line.amount;
  }

  return total;
}

export function resolveIncomeStatementPeriod({
  from = null,
  to = null,
}: Partial<IncomeStatementFilters> = {}): IncomeStatementPeriod {
  const validTo = to && parseBusinessDate(to) ? to : null;
  const validFrom = from && parseBusinessDate(from) ? from : null;
  const resolvedTo = validTo ?? getTodayBusinessDateInput();
  const resolvedFrom = validFrom ?? `${resolvedTo.slice(0, 8)}01`;
  const start = parseBusinessDate(resolvedFrom);
  const end = parseBusinessDate(resolvedTo);

  if (!start || !end) {
    const message = "Enter a valid start date and end date";
    return {
      ok: false,
      message,
      fieldErrors: { from: [message], to: [message] },
    };
  }

  if (start.getTime() > end.getTime()) {
    const message = "Start date must be on or before the end date";
    return {
      ok: false,
      message,
      fieldErrors: { from: [message], to: [message] },
    };
  }

  return { ok: true, from: resolvedFrom, to: resolvedTo };
}

export function buildIncomeStatement({
  ledger,
  from,
  to,
}: {
  ledger: GeneralLedger;
  from: string;
  to: string;
}): IncomeStatement {
  const period = resolveIncomeStatementPeriod({ from, to });

  if (!period.ok) {
    throw new ValidationError(period.message, period.fieldErrors);
  }

  const views = getGeneralLedgerAccountViews(ledger, {
    from: period.from,
    to: period.to,
    accountId: "all",
    accountType: "all",
  });

  let salesRevenue = 0;
  let salesReturns = 0;
  const otherRevenueLines: IncomeStatementLine[] = [];
  let businessExpenses = 0;
  const otherExpenseLines: IncomeStatementLine[] = [];
  let purchases = 0;
  let purchaseReturns = 0;
  let hasEntriesInPeriod = false;
  let hasReportActivity = false;

  for (const view of views) {
    if (view.entries.length > 0) {
      hasEntriesInPeriod = true;
    }

    const { account } = view;

    if (account.type === "income") {
      if (view.entries.length > 0) {
        hasReportActivity = true;
      }

      // Income accounts are credits. A debit on Sales Returns reduces revenue.
      const contribution = view.periodCredits - view.periodDebits;

      if (account.code === INCOME_STATEMENT_ACCOUNT_CODES.salesRevenue) {
        salesRevenue += contribution;
      } else if (
        account.code === INCOME_STATEMENT_ACCOUNT_CODES.salesReturns
      ) {
        salesReturns -= contribution;
      } else if (view.entries.length > 0) {
        otherRevenueLines.push({
          accountId: account.id,
          code: account.code,
          name: account.name,
          amount: contribution,
        });
      }
    } else if (account.type === "expense") {
      if (view.entries.length > 0) {
        hasReportActivity = true;
      }

      // Expense accounts are debits. Purchases are inventory costs, so keep them
      // separate from ordinary operating expenses.
      const contribution = view.periodDebits - view.periodCredits;

      if (account.code === INCOME_STATEMENT_ACCOUNT_CODES.businessExpenses) {
        businessExpenses += contribution;
      } else if (account.code === INCOME_STATEMENT_ACCOUNT_CODES.purchases) {
        purchases += contribution;
      } else if (
        account.code === INCOME_STATEMENT_ACCOUNT_CODES.purchaseReturns
      ) {
        purchaseReturns -= contribution;
      } else if (view.entries.length > 0) {
        otherExpenseLines.push({
          accountId: account.id,
          code: account.code,
          name: account.name,
          amount: contribution,
        });
      }
    }
  }

  const otherRevenueTotal = sumLines(otherRevenueLines);
  const netRevenue = salesRevenue - salesReturns;
  const totalRevenue = netRevenue + otherRevenueTotal;
  const otherExpensesTotal = sumLines(otherExpenseLines);
  const totalExpenses = businessExpenses + otherExpensesTotal;
  const netPurchases = purchases - purchaseReturns;
  // Purchases are deducted here, but they stay out of totalExpenses because
  // inventory and Cost of Goods Sold adjustments are not tracked.
  const preliminaryResult = totalRevenue - totalExpenses - netPurchases;

  return {
    business: ledger.business,
    from: period.from,
    to: period.to,
    salesRevenue,
    salesReturns,
    netRevenue,
    otherRevenueLines,
    otherRevenueTotal,
    totalRevenue,
    businessExpenses,
    otherExpenseLines,
    otherExpensesTotal,
    totalExpenses,
    purchases,
    purchaseReturns,
    netPurchases,
    preliminaryResult,
    hasTransactions: ledger.accounts.some(
      (section) => section.entries.length > 0,
    ),
    hasEntriesInPeriod,
    hasReportActivity,
    totalAccounts: ledger.accounts.length,
  };
}
