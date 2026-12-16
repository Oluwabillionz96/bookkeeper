import assert from "node:assert/strict";
import { test } from "node:test";

import {
  filterCashBookEntries,
  getCashBookTotals,
  type CashBookEntry,
} from "@/libs/cash-book";
import {
  formatBusinessDateInput,
  getTodayBusinessDateInput,
  isBusinessDateOnly,
  parseBusinessDate,
} from "@/libs/business-date";
import { getDateRangeBounds, isWithinDateRange } from "@/libs/date-filter";
import { formatDate, formatDateInput, formatDateRangeLabel } from "@/libs/format";
import {
  filterGeneralJournalEntries,
  getGeneralJournalTotals,
  type GeneralJournalEntry,
} from "@/libs/general-journal";
import {
  buildGeneralLedger,
  getGeneralLedgerAccountViews,
  getGeneralLedgerPeriodTotals,
  type GeneralLedgerAccount,
  type GeneralLedgerLineRow,
} from "@/libs/general-ledger";
import {
  filterPurchasesBookEntries,
  getPurchasesBookTotals,
  type PurchasesBookEntry,
} from "@/libs/purchases-book";
import {
  filterReturnBookEntries,
  type ReturnBookEntry,
} from "@/libs/return-book";
import {
  filterSalesBookEntries,
  getSalesBookTotals,
  type SalesBookEntry,
} from "@/libs/sales-book";
import {
  parseTransactionDateInput,
  transactionDateSchema,
} from "@/libs/transaction-interpretation";
import {
  buildDebtorsBook,
  getDebtorsAccountViews,
  getDebtorsTotals,
  type DebtorLineRow,
} from "@/libs/debtors";
import {
  buildCreditorsBook,
  getCreditorsAccountViews,
  getCreditorsTotals,
  type CreditorLineRow,
} from "@/libs/creditors";

const RANGE = { from: "2026-12-09", to: "2026-12-10" };
const BUSINESS = { id: "business-1", name: "Test Business" };

function day(value: string) {
  const date = parseBusinessDate(value);

  if (!date) {
    throw new Error(`Invalid test date: ${value}`);
  }

  return date;
}

test("business dates use UTC midnight and reject invalid calendar dates", () => {
  const parsed = day("2026-12-09");

  assert.equal(parsed.toISOString(), "2026-12-09T00:00:00.000Z");
  assert.equal(parsed.getTime(), Date.UTC(2026, 11, 9));
  assert.equal(isBusinessDateOnly(parsed), true);
  assert.equal(
    isBusinessDateOnly(new Date("2026-12-08T23:00:00.000Z")),
    false,
  );
  assert.equal(formatBusinessDateInput(parsed), "2026-12-09");
  assert.equal(
    parseTransactionDateInput("2026-12-09").toISOString(),
    "2026-12-09T00:00:00.000Z",
  );

  for (const invalid of [
    "",
    null,
    "2026-2-9",
    "2026-02-30",
    "2026-13-01",
    "2026-00-10",
    "not-a-date",
  ]) {
    assert.equal(parseBusinessDate(invalid), null);
  }

  assert.throws(() => parseTransactionDateInput("2026-02-30"), RangeError);
  assert.equal(transactionDateSchema.safeParse("2026-12-09").success, true);
  assert.equal(transactionDateSchema.safeParse("2026-02-30").success, false);
});

test("today defaults to the Africa/Lagos business date", () => {
  assert.equal(
    getTodayBusinessDateInput(new Date("2026-12-08T22:59:59.000Z")),
    "2026-12-08",
  );
  assert.equal(
    getTodayBusinessDateInput(new Date("2026-12-08T23:00:00.000Z")),
    "2026-12-09",
  );
  assert.equal(
    getTodayBusinessDateInput(new Date("2026-12-08T23:30:00.000Z")),
    "2026-12-09",
  );
});

test("date display, parsing, and ranges are independent of runtime timezone", () => {
  const originalTimeZone = process.env.TZ;

  try {
    for (const timeZone of [
      "UTC",
      "America/Los_Angeles",
      "Europe/London",
      "Pacific/Kiritimati",
    ]) {
      process.env.TZ = timeZone;

      const date = day("2026-12-09");
      const bounds = getDateRangeBounds(RANGE);

      assert.equal(date.toISOString(), "2026-12-09T00:00:00.000Z");
      assert.equal(formatDate(date), "9 Dec 2026");
      assert.equal(formatDateInput("2026-12-09"), "9 Dec 2026");
      assert.equal(
        formatDateRangeLabel(RANGE),
        "9 Dec 2026 – 10 Dec 2026",
      );
      assert.equal(
        getTodayBusinessDateInput(new Date("2026-12-08T23:30:00.000Z")),
        "2026-12-09",
      );
      assert.deepEqual(bounds, {
        startTime: Date.UTC(2026, 11, 9),
        endTime: Date.UTC(2026, 11, 10, 23, 59, 59, 999),
      });
    }
  } finally {
    if (originalTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimeZone;
    }
  }
});

test("date range bounds include both endpoints and ignore invalid filters", () => {
  const bounds = getDateRangeBounds(RANGE);

  assert.equal(isWithinDateRange(day("2026-12-09"), bounds), true);
  assert.equal(isWithinDateRange(day("2026-12-10"), bounds), true);
  assert.equal(isWithinDateRange(day("2026-12-08"), bounds), false);
  assert.equal(isWithinDateRange(day("2026-12-11"), bounds), false);
  assert.equal(
    isWithinDateRange(new Date(bounds.startTime! - 1), bounds),
    false,
  );
  assert.equal(
    isWithinDateRange(new Date(bounds.endTime! + 1), bounds),
    false,
  );
  assert.deepEqual(getDateRangeBounds({ from: "2026-02-30", to: "bad" }), {
    startTime: null,
    endTime: null,
  });
});

test("transaction writes reject non-date-only timestamps", async () => {
  process.env.BOOKKEEPER_DB_URL = "file::memory:";
  process.env.BOOKKEEPER_DB_AUTHTOKEN = "";

  const { recordTransactionSchema } = await import("@/services/transaction");
  const base = {
    businessId: "business-1",
    description: "Cash sale",
    amount: 100,
    scenario: "cash_sale",
    paymentMethod: "cash",
  };

  assert.equal(
    recordTransactionSchema.safeParse({
      ...base,
      transactionDate: day("2026-12-09"),
    }).success,
    true,
  );
  assert.equal(
    recordTransactionSchema.safeParse({
      ...base,
      transactionDate: new Date("2026-12-08T23:00:00.000Z"),
    }).success,
    false,
  );
});

test("cash, sales, and purchases books filter by calendar day inclusively", () => {
  const cashEntries: CashBookEntry[] = [
    {
      id: "before",
      journalEntryId: "j-before",
      transactionId: "t-before",
      transactionDate: day("2026-12-08"),
      description: "Before",
      paymentAccount: "cash",
      moneyReceived: 100,
      moneyPaid: 0,
      runningBalance: 100,
    },
    {
      id: "start",
      journalEntryId: "j-start",
      transactionId: "t-start",
      transactionDate: day("2026-12-09"),
      description: "Start",
      paymentAccount: "cash",
      moneyReceived: 50,
      moneyPaid: 0,
      runningBalance: 150,
    },
    {
      id: "end",
      journalEntryId: "j-end",
      transactionId: "t-end",
      transactionDate: day("2026-12-10"),
      description: "End",
      paymentAccount: "bank",
      moneyReceived: 0,
      moneyPaid: 20,
      runningBalance: 130,
    },
    {
      id: "after",
      journalEntryId: "j-after",
      transactionId: "t-after",
      transactionDate: day("2026-12-11"),
      description: "After",
      paymentAccount: "cash",
      moneyReceived: 999,
      moneyPaid: 0,
      runningBalance: 1129,
    },
  ];
  const cash = filterCashBookEntries(cashEntries, {
    ...RANGE,
    account: "all",
    money: "all",
  });

  assert.deepEqual(
    cash.map((entry) => entry.id),
    ["start", "end"],
  );
  assert.deepEqual(getCashBookTotals(cash), {
    moneyReceived: 50,
    moneyPaid: 20,
  });

  const salesEntries: SalesBookEntry[] = [
    {
      id: "sales-before",
      transactionId: "sales-before",
      transactionDate: day("2026-12-08"),
      description: "Before",
      amount: 100,
      saleType: "cash",
    },
    {
      id: "sales-start",
      transactionId: "sales-start",
      transactionDate: day("2026-12-09"),
      description: "Start",
      amount: 50,
      saleType: "credit",
    },
    {
      id: "sales-end",
      transactionId: "sales-end",
      transactionDate: day("2026-12-10"),
      description: "End",
      amount: 25,
      saleType: "cash",
    },
    {
      id: "sales-after",
      transactionId: "sales-after",
      transactionDate: day("2026-12-11"),
      description: "After",
      amount: 999,
      saleType: "cash",
    },
  ];
  const sales = filterSalesBookEntries(salesEntries, {
    ...RANGE,
    saleType: "all",
  });

  assert.deepEqual(
    sales.map((entry) => entry.id),
    ["sales-start", "sales-end"],
  );
  assert.deepEqual(getSalesBookTotals(sales), {
    totalSales: 75,
    cashSales: 25,
    creditSales: 50,
  });
  assert.deepEqual(
    filterSalesBookEntries(salesEntries, { ...RANGE, saleType: "cash" }).map(
      (entry) => entry.id,
    ),
    ["sales-end"],
  );

  const purchaseEntries: PurchasesBookEntry[] = [
    {
      id: "purchase-before",
      transactionId: "purchase-before",
      transactionDate: day("2026-12-08"),
      description: "Before",
      amount: 100,
      purchaseType: "cash",
    },
    {
      id: "purchase-start",
      transactionId: "purchase-start",
      transactionDate: day("2026-12-09"),
      description: "Start",
      amount: 50,
      purchaseType: "credit",
    },
    {
      id: "purchase-end",
      transactionId: "purchase-end",
      transactionDate: day("2026-12-10"),
      description: "End",
      amount: 25,
      purchaseType: "cash",
    },
    {
      id: "purchase-after",
      transactionId: "purchase-after",
      transactionDate: day("2026-12-11"),
      description: "After",
      amount: 999,
      purchaseType: "cash",
    },
  ];
  const purchases = filterPurchasesBookEntries(purchaseEntries, {
    ...RANGE,
    purchaseType: "all",
  });

  assert.deepEqual(
    purchases.map((entry) => entry.id),
    ["purchase-start", "purchase-end"],
  );
  assert.deepEqual(getPurchasesBookTotals(purchases), {
    totalPurchases: 75,
    cashPurchases: 25,
    creditPurchases: 50,
  });
});

test("sales and purchases return books filter by calendar day", () => {
  const entries: ReturnBookEntry<"sales_return" | "purchase_return">[] = [
    {
      id: "return-before",
      transactionId: "return-before",
      transactionDate: day("2026-12-08"),
      description: "Before",
      amount: 100,
      returnType: "sales_return",
    },
    {
      id: "return-start",
      transactionId: "return-start",
      transactionDate: day("2026-12-09"),
      description: "Start",
      amount: 50,
      returnType: "sales_return",
    },
    {
      id: "return-end",
      transactionId: "return-end",
      transactionDate: day("2026-12-10"),
      description: "End",
      amount: 25,
      returnType: "purchase_return",
    },
    {
      id: "return-after",
      transactionId: "return-after",
      transactionDate: day("2026-12-11"),
      description: "After",
      amount: 999,
      returnType: "purchase_return",
    },
  ];

  assert.deepEqual(
    filterReturnBookEntries(entries, { ...RANGE, returnType: "all" }).map(
      (entry) => entry.id,
    ),
    ["return-start", "return-end"],
  );
  assert.deepEqual(
    filterReturnBookEntries(entries, {
      ...RANGE,
      returnType: "sales_return",
    }).map((entry) => entry.id),
    ["return-start"],
  );
  assert.deepEqual(
    filterReturnBookEntries(entries, {
      ...RANGE,
      returnType: "purchase_return",
    }).map((entry) => entry.id),
    ["return-end"],
  );
});

test("general journal filters and totals use the same calendar dates", () => {
  const makeEntry = (
    id: string,
    transactionDate: Date,
    transactionType: GeneralJournalEntry["transactionType"],
    amount: number,
  ): GeneralJournalEntry => ({
    id,
    journalEntryId: `journal-${id}`,
    transactionId: `transaction-${id}`,
    transactionDate,
    description: id,
    transactionType,
    lines: [
      {
        id: `debit-${id}`,
        accountCode: "1001",
        accountName: "Cash",
        debit: amount,
        credit: 0,
      },
      {
        id: `credit-${id}`,
        accountCode: "4001",
        accountName: "Sales",
        debit: 0,
        credit: amount,
      },
    ],
  });
  const entries = [
    makeEntry("before", day("2026-12-08"), "sale", 100),
    makeEntry("start", day("2026-12-09"), "sale", 50),
    makeEntry("end", day("2026-12-10"), "expense", 25),
    makeEntry("after", day("2026-12-11"), "sale", 999),
  ];
  const filtered = filterGeneralJournalEntries(entries, {
    ...RANGE,
    transactionType: "all",
  });

  assert.deepEqual(
    filtered.map((entry) => entry.id),
    ["start", "end"],
  );
  assert.deepEqual(getGeneralJournalTotals(filtered), {
    totalDebits: 75,
    totalCredits: 75,
  });
  assert.deepEqual(
    filterGeneralJournalEntries(entries, {
      ...RANGE,
      transactionType: "sale",
    }).map((entry) => entry.id),
    ["start"],
  );
});

test("general ledger opening, closing, and period totals share date semantics", () => {
  const account: GeneralLedgerAccount = {
    id: "account-cash",
    code: "1001",
    name: "Cash",
    type: "asset",
    normalBalance: "debit",
  };
  const makeRow = (
    id: string,
    transactionDate: Date,
    debit: number,
    credit: number,
  ): GeneralLedgerLineRow => ({
    lineId: `line-${id}`,
    accountId: account.id,
    accountBusinessId: BUSINESS.id,
    journalEntryId: `journal-${id}`,
    journalBusinessId: BUSINESS.id,
    transactionId: `transaction-${id}`,
    transactionBusinessId: BUSINESS.id,
    transactionDate,
    description: id,
    debit,
    credit,
    journalCreatedAt: transactionDate,
  });
  const ledger = buildGeneralLedger({
    business: BUSINESS,
    accounts: [account],
    rows: [
      makeRow("before", day("2026-12-08"), 100, 0),
      makeRow("start", day("2026-12-09"), 50, 0),
      makeRow("end", day("2026-12-10"), 0, 20),
      makeRow("after", day("2026-12-11"), 999, 0),
    ],
  });
  const views = getGeneralLedgerAccountViews(ledger, {
    ...RANGE,
    accountId: "all",
    accountType: "all",
  });
  const [view] = views;

  assert.equal(view.openingBalance, 100);
  assert.equal(view.closingBalance, 130);
  assert.equal(view.periodDebits, 50);
  assert.equal(view.periodCredits, 20);
  assert.deepEqual(
    view.entries.map((entry) => entry.id),
    ["line-start", "line-end"],
  );
  assert.deepEqual(getGeneralLedgerPeriodTotals(views), {
    periodDebits: 50,
    periodCredits: 20,
  });
});

test("debtors and creditors period views use consistent inclusive dates", () => {
  const debtorRows: DebtorLineRow[] = [
    {
      lineId: "debtor-before",
      journalEntryId: "journal-db",
      transactionId: "transaction-db",
      transactionDate: day("2026-12-08"),
      description: "Before",
      transactionType: "sale",
      debit: 100,
      credit: 0,
      journalCreatedAt: day("2026-12-08"),
      customerId: "customer-1",
      customerName: "Ada",
    },
    {
      lineId: "debtor-start",
      journalEntryId: "journal-ds",
      transactionId: "transaction-ds",
      transactionDate: day("2026-12-09"),
      description: "Start",
      transactionType: "customer_debt_repayment",
      debit: 0,
      credit: 30,
      journalCreatedAt: day("2026-12-09"),
      customerId: "customer-1",
      customerName: "Ada",
    },
    {
      lineId: "debtor-end",
      journalEntryId: "journal-de",
      transactionId: "transaction-de",
      transactionDate: day("2026-12-10"),
      description: "End",
      transactionType: "sale",
      debit: 50,
      credit: 0,
      journalCreatedAt: day("2026-12-10"),
      customerId: "customer-1",
      customerName: "Ada",
    },
    {
      lineId: "debtor-after",
      journalEntryId: "journal-da",
      transactionId: "transaction-da",
      transactionDate: day("2026-12-11"),
      description: "After",
      transactionType: "sale",
      debit: 999,
      credit: 0,
      journalCreatedAt: day("2026-12-11"),
      customerId: "customer-1",
      customerName: "Ada",
    },
  ];
  const debtors = buildDebtorsBook({
    business: BUSINESS,
    rows: debtorRows,
    controlAccountBalance: 1119,
  });
  const debtorViews = getDebtorsAccountViews(debtors, {
    ...RANGE,
    customer: "all",
    status: "all",
  });
  const [debtorView] = debtorViews;

  assert.equal(debtorView.openingBalance, 100);
  assert.equal(debtorView.closingBalance, 120);
  assert.equal(debtorView.periodDebits, 50);
  assert.equal(debtorView.periodCredits, 30);
  assert.equal(debtorView.periodCreditSales, 50);
  assert.equal(debtorView.periodRepayments, 30);
  assert.deepEqual(
    debtorView.entries.map((entry) => entry.id),
    ["debtor-start", "debtor-end"],
  );
  assert.deepEqual(getDebtorsTotals(debtorViews), {
    totalOutstanding: 120,
    totalCreditBalances: 0,
    periodCreditSales: 50,
    periodRepayments: 30,
    periodCreditReturns: 0,
    accountsWithBalance: 1,
    accountCount: 1,
  });

  const creditorRows: CreditorLineRow[] = [
    {
      lineId: "creditor-before",
      journalEntryId: "journal-cb",
      transactionId: "transaction-cb",
      transactionDate: day("2026-12-08"),
      description: "Before",
      transactionType: "purchase",
      debit: 0,
      credit: 100,
      journalCreatedAt: day("2026-12-08"),
      supplierId: "supplier-1",
      supplierName: "Adanna",
    },
    {
      lineId: "creditor-start",
      journalEntryId: "journal-cs",
      transactionId: "transaction-cs",
      transactionDate: day("2026-12-09"),
      description: "Start",
      transactionType: "supplier_debt_payment",
      debit: 30,
      credit: 0,
      journalCreatedAt: day("2026-12-09"),
      supplierId: "supplier-1",
      supplierName: "Adanna",
    },
    {
      lineId: "creditor-end",
      journalEntryId: "journal-ce",
      transactionId: "transaction-ce",
      transactionDate: day("2026-12-10"),
      description: "End",
      transactionType: "purchase",
      debit: 0,
      credit: 50,
      journalCreatedAt: day("2026-12-10"),
      supplierId: "supplier-1",
      supplierName: "Adanna",
    },
    {
      lineId: "creditor-after",
      journalEntryId: "journal-ca",
      transactionId: "transaction-ca",
      transactionDate: day("2026-12-11"),
      description: "After",
      transactionType: "purchase",
      debit: 0,
      credit: 999,
      journalCreatedAt: day("2026-12-11"),
      supplierId: "supplier-1",
      supplierName: "Adanna",
    },
  ];
  const creditors = buildCreditorsBook({
    business: BUSINESS,
    rows: creditorRows,
    controlAccountBalance: 1119,
  });
  const creditorViews = getCreditorsAccountViews(creditors, {
    ...RANGE,
    supplier: "all",
    status: "all",
  });
  const [creditorView] = creditorViews;

  assert.equal(creditorView.openingBalance, 100);
  assert.equal(creditorView.closingBalance, 120);
  assert.equal(creditorView.periodDebits, 30);
  assert.equal(creditorView.periodCredits, 50);
  assert.equal(creditorView.periodCreditPurchases, 50);
  assert.equal(creditorView.periodPayments, 30);
  assert.deepEqual(
    creditorView.entries.map((entry) => entry.id),
    ["creditor-start", "creditor-end"],
  );
  assert.deepEqual(getCreditorsTotals(creditorViews), {
    totalPayable: 120,
    totalDebitBalances: 0,
    periodCreditPurchases: 50,
    periodPayments: 30,
    periodCreditReturns: 0,
    accountsWithBalance: 1,
    accountCount: 1,
  });
});
