import type {
  CashBook,
  CashBookEntry,
  CashBookFilters,
  CashBookTotals,
} from "@/libs/cash-book";
import type {
  CreditorAccountView,
  CreditorsBook,
  CreditorsFilters,
  CreditorsTotals,
} from "@/libs/creditors";
import { getCreditorStatusLabel } from "@/libs/creditors";
import type {
  DebtorAccountView,
  DebtorsBook,
  DebtorsFilters,
  DebtorsTotals,
} from "@/libs/debtors";
import { getDebtorStatusLabel } from "@/libs/debtors";
import {
  formatDate,
  formatDateInput,
  formatDateRangeLabel,
  formatNaira,
} from "@/libs/format";
import type { IncomeStatement } from "@/libs/income-statement";
import type { TrialBalance } from "@/libs/trial-balance";

export type PdfColumnAlign = "left" | "right";

export type PdfTableColumn = {
  label: string;
  width: number;
  align?: PdfColumnAlign;
};

export type PdfTableRow =
  | { kind: "section"; label: string }
  | { kind: "item"; cells: string[] }
  | { kind: "subtotal"; cells: string[] }
  | { kind: "total"; cells: string[] };

export type PdfTable = {
  heading?: string;
  columns: PdfTableColumn[];
  rows: PdfTableRow[];
  emptyMessage?: string;
};

export type PdfSummaryItem = {
  label: string;
  value: string;
};

export type PdfDocumentModel = {
  businessName: string;
  title: string;
  periodLabel: string;
  details: string[];
  currencyLabel: string;
  generatedAt: string;
  summary: PdfSummaryItem[];
  tables: PdfTable[];
  notes: string[];
  filename: string;
};

export const CURRENCY_LABEL = "Nigerian Naira (₦)";

const generatedAtFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Africa/Lagos",
});

export function formatGeneratedAt(date: Date = new Date()) {
  return `${generatedAtFormatter.format(date)} WAT`;
}

function negate(amount: number) {
  return amount === 0 ? 0 : -amount;
}

function formatPeriodRange(filters: {
  from: string | null;
  to: string | null;
}) {
  const range = formatDateRangeLabel(filters);
  return range === "All dates" ? range : `For the period ${range}`;
}

function formatPeriodSlug(filters: { from: string | null; to: string | null }) {
  if (filters.from && filters.to) {
    return `${filters.from}-to-${filters.to}`;
  }

  if (filters.from) {
    return `from-${filters.from}`;
  }

  if (filters.to) {
    return `to-${filters.to}`;
  }

  return "all-dates";
}

function sanitizeFilenamePart(value: string) {
  const normalized = value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return normalized || "business";
}

function buildFilename(
  businessName: string,
  reportSlug: string,
  dateSlug: string,
) {
  return `${sanitizeFilenamePart(businessName)}-${reportSlug}-${dateSlug}.pdf`;
}

export function buildTrialBalancePdfDocument(
  report: TrialBalance,
  options: { generatedAt?: Date; includeZeroBalances?: boolean } = {},
): PdfDocumentModel {
  const generatedAt = options.generatedAt ?? new Date();
  const hasRows = report.rows.length > 0;
  const rows: PdfTableRow[] = report.rows.map((row) => ({
    kind: "item",
    cells: [
      row.code,
      row.name,
      row.debitBalance === 0 ? "—" : formatNaira(row.debitBalance),
      row.creditBalance === 0 ? "—" : formatNaira(row.creditBalance),
    ],
  }));

  if (hasRows) {
    rows.push({
      kind: "total",
      cells: [
        "",
        "Total",
        formatNaira(report.totalDebits),
        formatNaira(report.totalCredits),
      ],
    });
  }

  let emptyMessage: string | undefined;

  if (!hasRows) {
    if (!report.hasTransactions) {
      emptyMessage = "No transactions have been recorded yet.";
    } else if (!report.hasEntriesAsOf) {
      emptyMessage = "No account balances exist as of this date.";
    } else {
      emptyMessage = "All accounts have a zero balance as of this date.";
    }
  }

  const notes: string[] = [];

  if (!report.isBalanced) {
    notes.push(
      `Total debits and total credits do not match. The difference is ${formatNaira(
        Math.abs(report.totalDebits - report.totalCredits),
      )}. Check the journal entries for mistakes.`,
    );
  }

  if (options.includeZeroBalances) {
    notes.push("All accounts are shown, including accounts with a zero balance.");
  } else if (hasRows) {
    notes.push("Accounts with a zero balance are hidden.");
  }

  notes.push("This report is not audited.");

  return {
    businessName: report.business.name,
    title: "Trial Balance",
    periodLabel: `As of ${formatDateInput(report.asOf)}`,
    details: [
      options.includeZeroBalances
        ? "Accounts: All accounts including zero balances"
        : "Accounts: Non-zero balances only",
    ],
    currencyLabel: CURRENCY_LABEL,
    generatedAt: formatGeneratedAt(generatedAt),
    summary: [
      {
        label: "Total debit balances",
        value: formatNaira(report.totalDebits),
      },
      {
        label: "Total credit balances",
        value: formatNaira(report.totalCredits),
      },
      {
        label: "Status",
        value: report.isBalanced ? "Balanced" : "Not balanced",
      },
    ],
    tables: [
      {
        heading: "Account balances",
        columns: [
          { label: "Code", width: 0.75 },
          { label: "Account name", width: 2.8 },
          { label: "Debit balance", width: 1.5, align: "right" },
          { label: "Credit balance", width: 1.5, align: "right" },
        ],
        rows,
        emptyMessage,
      },
    ],
    notes,
    filename: buildFilename(report.business.name, "trial-balance", report.asOf),
  };
}

export function buildIncomeStatementPdfDocument(
  report: IncomeStatement,
  options: { generatedAt?: Date } = {},
): PdfDocumentModel {
  const generatedAt = options.generatedAt ?? new Date();
  const rows: PdfTableRow[] = [
    { kind: "section", label: "Revenue" },
    {
      kind: "item",
      cells: ["4001", "Sales Revenue", formatNaira(report.salesRevenue)],
    },
    {
      kind: "item",
      cells: [
        "4002",
        "Sales Returns",
        formatNaira(negate(report.salesReturns)),
      ],
    },
    ...report.otherRevenueLines.map<PdfTableRow>((line) => ({
      kind: "item",
      cells: [line.code, line.name, formatNaira(line.amount)],
    })),
    {
      kind: "subtotal",
      cells: ["", "Net revenue", formatNaira(report.netRevenue)],
    },
    {
      kind: "subtotal",
      cells: ["", "Total revenue", formatNaira(report.totalRevenue)],
    },
    { kind: "section", label: "Expenses" },
    {
      kind: "item",
      cells: ["5101", "Business Expenses", formatNaira(report.businessExpenses)],
    },
    ...report.otherExpenseLines.map<PdfTableRow>((line) => ({
      kind: "item",
      cells: [line.code, line.name, formatNaira(line.amount)],
    })),
    {
      kind: "subtotal",
      cells: ["", "Total expenses", formatNaira(report.totalExpenses)],
    },
    { kind: "section", label: "Purchases (inventory cost not adjusted)" },
    {
      kind: "item",
      cells: ["5001", "Purchases", formatNaira(report.purchases)],
    },
    {
      kind: "item",
      cells: [
        "5002",
        "Purchase Returns",
        formatNaira(negate(report.purchaseReturns)),
      ],
    },
    {
      kind: "subtotal",
      cells: ["", "Net purchases", formatNaira(report.netPurchases)],
    },
    {
      kind: "total",
      cells: [
        "",
        "Preliminary financial result",
        formatNaira(report.preliminaryResult),
      ],
    },
  ];
  const notes: string[] = [];

  if (!report.hasReportActivity) {
    notes.push("No revenue, expenses, or purchases were recorded in this period.");
  }

  notes.push(
    "The preliminary financial result is total revenue minus total expenses and net purchases.",
    "Inventory and Cost of Goods Sold adjustments are not included. The preliminary financial result is not a final net profit or loss and is not audited.",
    "Purchases are shown separately and are not counted as ordinary operating expenses. Sales returns reduce revenue.",
  );

  return {
    businessName: report.business.name,
    title: "Income Statement",
    periodLabel: `For the period ${formatDateRangeLabel({
      from: report.from,
      to: report.to,
    })}`,
    details: [],
    currencyLabel: CURRENCY_LABEL,
    generatedAt: formatGeneratedAt(generatedAt),
    summary: [
      { label: "Total revenue", value: formatNaira(report.totalRevenue) },
      { label: "Total expenses", value: formatNaira(report.totalExpenses) },
      {
        label: "Preliminary financial result",
        value: formatNaira(report.preliminaryResult),
      },
    ],
    tables: [
      {
        heading: "Statement",
        columns: [
          { label: "Code", width: 0.75 },
          { label: "Account", width: 2.8 },
          { label: "Amount", width: 1.6, align: "right" },
        ],
        rows,
      },
    ],
    notes,
    filename: buildFilename(
      report.business.name,
      "income-statement",
      `${report.from}-to-${report.to}`,
    ),
  };
}

export function buildCashBookPdfDocument({
  report,
  entries,
  totals,
  filters,
  generatedAt = new Date(),
}: {
  report: CashBook;
  entries: CashBookEntry[];
  totals: CashBookTotals;
  filters: CashBookFilters;
  generatedAt?: Date;
}): PdfDocumentModel {
  const details: string[] = [];

  if (filters.account !== "all") {
    details.push(
      `Account: ${filters.account === "cash" ? "Cash" : "Bank"} only`,
    );
  }

  if (filters.money !== "all") {
    details.push(
      `Money: ${filters.money === "received" ? "Received only" : "Paid only"}`,
    );
  }

  const rows: PdfTableRow[] = entries.map((entry) => ({
    kind: "item",
    cells: [
      formatDate(entry.transactionDate),
      entry.description,
      entry.paymentAccount === "cash" ? "Cash" : "Bank",
      entry.moneyReceived > 0 ? formatNaira(entry.moneyReceived) : "—",
      entry.moneyPaid > 0 ? formatNaira(entry.moneyPaid) : "—",
      formatNaira(entry.runningBalance),
    ],
  }));

  if (entries.length > 0) {
    rows.push({
      kind: "total",
      cells: [
        "",
        "Total",
        "",
        formatNaira(totals.moneyReceived),
        formatNaira(totals.moneyPaid),
        "",
      ],
    });
  }

  return {
    businessName: report.business.name,
    title: "Cash Book",
    periodLabel: formatPeriodRange(filters),
    details,
    currencyLabel: CURRENCY_LABEL,
    generatedAt: formatGeneratedAt(generatedAt),
    summary: [
      {
        label: "Opening cash",
        value: formatNaira(report.openingBalance.cash),
      },
      {
        label: "Opening bank",
        value: formatNaira(report.openingBalance.bank),
      },
      {
        label: "Money received",
        value: formatNaira(totals.moneyReceived),
      },
      {
        label: "Money paid",
        value: formatNaira(totals.moneyPaid),
      },
      {
        label: "Closing cash",
        value: formatNaira(report.closingBalance.cash),
      },
      {
        label: "Closing bank",
        value: formatNaira(report.closingBalance.bank),
      },
    ],
    tables: [
      {
        heading: "Cash and bank movements",
        columns: [
          { label: "Date", width: 0.95 },
          { label: "Description", width: 2.6 },
          { label: "Account", width: 0.8 },
          { label: "Money received", width: 1.35, align: "right" },
          { label: "Money paid", width: 1.25, align: "right" },
          { label: "Running balance", width: 1.45, align: "right" },
        ],
        rows,
        emptyMessage: "No cash or bank transactions match the selected filters.",
      },
    ],
    notes: [
      "Opening and closing balances show the recorded cash and bank balances. Money received and money paid cover the selected period.",
      "This report is not audited.",
    ],
    filename: buildFilename(
      report.business.name,
      "cash-book",
      formatPeriodSlug(filters),
    ),
  };
}

export function buildDebtorsSummaryPdfDocument({
  report,
  views,
  totals,
  filters,
  generatedAt = new Date(),
}: {
  report: DebtorsBook;
  views: DebtorAccountView[];
  totals: DebtorsTotals;
  filters: DebtorsFilters;
  generatedAt?: Date;
}): PdfDocumentModel {
  const details: string[] = [];

  if (filters.customer !== "all") {
    const selected = report.accounts.find(
      (account) => account.id === filters.customer,
    );
    details.push(`Customer: ${selected?.name ?? "Selected customer"}`);
  }

  if (filters.status !== "all") {
    details.push(`Status: ${getDebtorStatusLabel(filters.status)}`);
  }

  const rows: PdfTableRow[] = views.map((view) => ({
    kind: "item",
    cells: [
      view.account.name,
      getDebtorStatusLabel(view.status),
      formatNaira(view.closingBalance),
    ],
  }));

  if (views.length > 0) {
    rows.push({
      kind: "total",
      cells: [
        "Total receivables",
        "",
        formatNaira(totals.totalOutstanding),
      ],
    });
  }

  const notes = [
    "Outstanding balances show amounts customers owe as of the end of the selected period. Negative balances are customer credit balances.",
  ];

  if (totals.totalCreditBalances > 0) {
    notes.push(
      `Customer credit balances total ${formatNaira(totals.totalCreditBalances)}.`,
    );
  }

  notes.push("This report is not audited.");

  return {
    businessName: report.business.name,
    title: "Debtors Summary",
    periodLabel: formatPeriodRange(filters),
    details,
    currencyLabel: CURRENCY_LABEL,
    generatedAt: formatGeneratedAt(generatedAt),
    summary: [
      {
        label: "Total receivables",
        value: formatNaira(totals.totalOutstanding),
      },
    ],
    tables: [
      {
        heading: "Customer balances",
        columns: [
          { label: "Customer", width: 2.8 },
          { label: "Status", width: 1.1 },
          { label: "Outstanding balance", width: 1.6, align: "right" },
        ],
        rows,
        emptyMessage: "No customer receivables match the selected filters.",
      },
    ],
    notes,
    filename: buildFilename(
      report.business.name,
      "debtors-summary",
      formatPeriodSlug(filters),
    ),
  };
}

export function buildCreditorsSummaryPdfDocument({
  report,
  views,
  totals,
  filters,
  generatedAt = new Date(),
}: {
  report: CreditorsBook;
  views: CreditorAccountView[];
  totals: CreditorsTotals;
  filters: CreditorsFilters;
  generatedAt?: Date;
}): PdfDocumentModel {
  const details: string[] = [];

  if (filters.supplier !== "all") {
    const selected = report.accounts.find(
      (account) => account.id === filters.supplier,
    );
    details.push(`Supplier: ${selected?.name ?? "Selected supplier"}`);
  }

  if (filters.status !== "all") {
    details.push(`Status: ${getCreditorStatusLabel(filters.status)}`);
  }

  const rows: PdfTableRow[] = views.map((view) => ({
    kind: "item",
    cells: [
      view.account.name,
      getCreditorStatusLabel(view.status),
      formatNaira(view.closingBalance),
    ],
  }));

  if (views.length > 0) {
    rows.push({
      kind: "total",
      cells: ["Total payables", "", formatNaira(totals.totalPayable)],
    });
  }

  const notes = [
    "Outstanding balances show amounts owed to suppliers as of the end of the selected period. Negative balances are supplier debit balances.",
  ];

  if (totals.totalDebitBalances > 0) {
    notes.push(
      `Supplier debit balances total ${formatNaira(totals.totalDebitBalances)}.`,
    );
  }

  notes.push("This report is not audited.");

  return {
    businessName: report.business.name,
    title: "Creditors Summary",
    periodLabel: formatPeriodRange(filters),
    details,
    currencyLabel: CURRENCY_LABEL,
    generatedAt: formatGeneratedAt(generatedAt),
    summary: [
      {
        label: "Total payables",
        value: formatNaira(totals.totalPayable),
      },
    ],
    tables: [
      {
        heading: "Supplier balances",
        columns: [
          { label: "Supplier", width: 2.8 },
          { label: "Status", width: 1.1 },
          { label: "Outstanding balance", width: 1.6, align: "right" },
        ],
        rows,
        emptyMessage: "No supplier payables match the selected filters.",
      },
    ],
    notes,
    filename: buildFilename(
      report.business.name,
      "creditors-summary",
      formatPeriodSlug(filters),
    ),
  };
}
