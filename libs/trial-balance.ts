import {
  getTodayBusinessDateInput,
  parseBusinessDate,
} from "@/libs/business-date";
import {
  getGeneralLedgerAccountViews,
  type GeneralLedger,
  type GeneralLedgerAccountType,
} from "@/libs/general-ledger";

export type TrialBalanceRow = {
  accountId: string;
  code: string;
  name: string;
  type: GeneralLedgerAccountType;
  normalBalance: "debit" | "credit";
  debitBalance: number;
  creditBalance: number;
};

export type TrialBalance = {
  business: {
    id: string;
    name: string;
  };
  asOf: string;
  rows: TrialBalanceRow[];
  totalDebits: number;
  totalCredits: number;
  isBalanced: boolean;
  totalAccounts: number;
  hasTransactions: boolean;
  hasEntriesAsOf: boolean;
};

export type TrialBalanceFilters = {
  asOf: string;
  includeZeroBalances: boolean;
};

export function resolveTrialBalanceAsOfDate(
  value: string | null | undefined,
): string {
  return value && parseBusinessDate(value) ? value : getTodayBusinessDateInput();
}

function toTrialBalanceRow({
  account,
  closingBalance,
}: {
  account: {
    id: string;
    code: string;
    name: string;
    type: GeneralLedgerAccountType;
    normalBalance: "debit" | "credit";
  };
  closingBalance: number;
}): TrialBalanceRow {
  let debitBalance = 0;
  let creditBalance = 0;

  if (closingBalance > 0) {
    if (account.normalBalance === "debit") {
      debitBalance = closingBalance;
    } else {
      creditBalance = closingBalance;
    }
  } else if (closingBalance < 0) {
    if (account.normalBalance === "debit") {
      creditBalance = -closingBalance;
    } else {
      debitBalance = -closingBalance;
    }
  }

  return {
    accountId: account.id,
    code: account.code,
    name: account.name,
    type: account.type,
    normalBalance: account.normalBalance,
    debitBalance,
    creditBalance,
  };
}

export function buildTrialBalance({
  ledger,
  asOf,
  includeZeroBalances = false,
}: {
  ledger: GeneralLedger;
  asOf?: string | null;
  includeZeroBalances?: boolean;
}): TrialBalance {
  const resolvedAsOf = resolveTrialBalanceAsOfDate(asOf);
  const views = getGeneralLedgerAccountViews(ledger, {
    from: null,
    to: resolvedAsOf,
    accountId: "all",
    accountType: "all",
  });
  const allRows = views.map((view) =>
    toTrialBalanceRow({
      account: view.account,
      closingBalance: view.closingBalance,
    }),
  );
  const rows = includeZeroBalances
    ? allRows
    : allRows.filter(
        (row) => row.debitBalance !== 0 || row.creditBalance !== 0,
      );

  let totalDebits = 0;
  let totalCredits = 0;

  for (const row of rows) {
    totalDebits += row.debitBalance;
    totalCredits += row.creditBalance;
  }

  return {
    business: ledger.business,
    asOf: resolvedAsOf,
    rows,
    totalDebits,
    totalCredits,
    isBalanced: totalDebits === totalCredits,
    totalAccounts: ledger.accounts.length,
    hasTransactions: ledger.accounts.some(
      (section) => section.entries.length > 0,
    ),
    hasEntriesAsOf: views.some((view) => view.entries.length > 0),
  };
}
