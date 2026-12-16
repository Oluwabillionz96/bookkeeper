import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { businesses, suppliers, transactions, users } from "@/db/schema";
import { getTodayBusinessDateInput, parseBusinessDate } from "@/libs/business-date";
import { ValidationError } from "@/libs/errors";
import {
  buildGeneralLedger,
  type GeneralLedgerAccount,
  type GeneralLedgerLineRow,
} from "@/libs/general-ledger";
import {
  buildIncomeStatement,
  resolveIncomeStatementPeriod,
} from "@/libs/income-statement";

const BUSINESS = { id: "business-1", name: "Test Business" };

const ACCOUNTS: GeneralLedgerAccount[] = [
  {
    id: "acc-cash",
    code: "1001",
    name: "Cash",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "acc-bank",
    code: "1002",
    name: "Bank",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "acc-receivable",
    code: "1101",
    name: "Accounts Receivable",
    type: "asset",
    normalBalance: "debit",
  },
  {
    id: "acc-payable",
    code: "2001",
    name: "Accounts Payable",
    type: "liability",
    normalBalance: "credit",
  },
  {
    id: "acc-capital",
    code: "3001",
    name: "Owner's Capital",
    type: "equity",
    normalBalance: "credit",
  },
  {
    id: "acc-drawings",
    code: "3002",
    name: "Owner's Drawings",
    type: "equity",
    normalBalance: "debit",
  },
  {
    id: "acc-sales",
    code: "4001",
    name: "Sales Revenue",
    type: "income",
    normalBalance: "credit",
  },
  {
    id: "acc-sales-returns",
    code: "4002",
    name: "Sales Returns",
    type: "income",
    normalBalance: "debit",
  },
  {
    id: "acc-purchases",
    code: "5001",
    name: "Purchases",
    type: "expense",
    normalBalance: "debit",
  },
  {
    id: "acc-purchase-returns",
    code: "5002",
    name: "Purchase Returns",
    type: "expense",
    normalBalance: "credit",
  },
  {
    id: "acc-expenses",
    code: "5101",
    name: "Business Expenses",
    type: "expense",
    normalBalance: "debit",
  },
];

const ACCOUNT_BY_CODE = new Map(
  ACCOUNTS.map((account) => [account.code, account]),
);

function day(value: string) {
  const date = parseBusinessDate(value);

  if (!date) {
    throw new Error(`Invalid test date: ${value}`);
  }

  return date;
}

function makeEntryRows(
  key: string,
  date: string,
  lines: { code: string; debit: number; credit: number }[],
): GeneralLedgerLineRow[] {
  return lines.map((line, index) => {
    const account = ACCOUNT_BY_CODE.get(line.code);

    if (!account) {
      throw new Error(`Unknown test account code: ${line.code}`);
    }

    return {
      lineId: `${key}-line-${index}`,
      accountId: account.id,
      accountBusinessId: BUSINESS.id,
      journalEntryId: `journal-${key}`,
      journalBusinessId: BUSINESS.id,
      transactionId: `transaction-${key}`,
      transactionBusinessId: BUSINESS.id,
      transactionDate: day(date),
      description: key,
      debit: line.debit,
      credit: line.credit,
      journalCreatedAt: day(date),
    };
  });
}

function ledgerWith(rows: GeneralLedgerLineRow[]) {
  return buildGeneralLedger({
    business: BUSINESS,
    accounts: ACCOUNTS,
    rows,
  });
}

test("builds revenue, returns, expenses, purchases, and preliminary result from ledger lines", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("capital", "2020-01-15", [
      { code: "1001", debit: 200_000, credit: 0 },
      { code: "3001", debit: 0, credit: 200_000 },
    ]),
    ...makeEntryRows("cash-sale", "2020-01-15", [
      { code: "1001", debit: 100_000, credit: 0 },
      { code: "4001", debit: 0, credit: 100_000 },
    ]),
    ...makeEntryRows("credit-sale", "2020-01-15", [
      { code: "1101", debit: 60_000, credit: 0 },
      { code: "4001", debit: 0, credit: 60_000 },
    ]),
    ...makeEntryRows("sales-return", "2020-01-15", [
      { code: "4002", debit: 15_000, credit: 0 },
      { code: "1001", debit: 0, credit: 15_000 },
    ]),
    ...makeEntryRows("repayment", "2020-01-15", [
      { code: "1001", debit: 20_000, credit: 0 },
      { code: "1101", debit: 0, credit: 20_000 },
    ]),
    ...makeEntryRows("withdrawal", "2020-01-15", [
      { code: "3002", debit: 10_000, credit: 0 },
      { code: "1001", debit: 0, credit: 10_000 },
    ]),
    ...makeEntryRows("purchase", "2020-01-15", [
      { code: "5001", debit: 30_000, credit: 0 },
      { code: "1001", debit: 0, credit: 30_000 },
    ]),
    ...makeEntryRows("purchase-return", "2020-01-15", [
      { code: "1001", debit: 5_000, credit: 0 },
      { code: "5002", debit: 0, credit: 5_000 },
    ]),
    ...makeEntryRows("expense", "2020-01-15", [
      { code: "5101", debit: 12_000, credit: 0 },
      { code: "1001", debit: 0, credit: 12_000 },
    ]),
  ]);
  const report = buildIncomeStatement({
    ledger,
    from: "2020-01-01",
    to: "2020-01-31",
  });

  assert.equal(report.salesRevenue, 160_000);
  assert.equal(report.salesReturns, 15_000);
  assert.equal(report.netRevenue, 145_000);
  assert.deepEqual(report.otherRevenueLines, []);
  assert.equal(report.otherRevenueTotal, 0);
  assert.equal(report.totalRevenue, 145_000);
  assert.equal(report.businessExpenses, 12_000);
  assert.deepEqual(report.otherExpenseLines, []);
  assert.equal(report.otherExpensesTotal, 0);
  assert.equal(report.totalExpenses, 12_000);
  assert.equal(report.purchases, 30_000);
  assert.equal(report.purchaseReturns, 5_000);
  assert.equal(report.netPurchases, 25_000);
  assert.equal(report.preliminaryResult, 108_000);
  assert.equal("netProfit" in report, false);
  assert.equal("result" in report, false);
  assert.equal(report.hasTransactions, true);
  assert.equal(report.hasEntriesInPeriod, true);
  assert.equal(report.hasReportActivity, true);
  assert.equal(report.totalAccounts, ACCOUNTS.length);
});

test("excludes balance sheet movements and reports break-even when there is no report activity", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("opening", "2020-01-15", [
      { code: "1001", debit: 30_000, credit: 0 },
      { code: "3001", debit: 0, credit: 30_000 },
    ]),
    ...makeEntryRows("investment", "2020-01-15", [
      { code: "1002", debit: 50_000, credit: 0 },
      { code: "3001", debit: 0, credit: 50_000 },
    ]),
    ...makeEntryRows("withdrawal", "2020-01-15", [
      { code: "3002", debit: 10_000, credit: 0 },
      { code: "1002", debit: 0, credit: 10_000 },
    ]),
    ...makeEntryRows("repayment", "2020-01-15", [
      { code: "1001", debit: 15_000, credit: 0 },
      { code: "1101", debit: 0, credit: 15_000 },
    ]),
  ]);
  const report = buildIncomeStatement({
    ledger,
    from: "2020-01-01",
    to: "2020-01-31",
  });

  assert.equal(report.salesRevenue, 0);
  assert.equal(report.salesReturns, 0);
  assert.equal(report.netRevenue, 0);
  assert.deepEqual(report.otherRevenueLines, []);
  assert.equal(report.totalRevenue, 0);
  assert.equal(report.businessExpenses, 0);
  assert.deepEqual(report.otherExpenseLines, []);
  assert.equal(report.totalExpenses, 0);
  assert.equal(report.purchases, 0);
  assert.equal(report.purchaseReturns, 0);
  assert.equal(report.netPurchases, 0);
  assert.equal(report.preliminaryResult, 0);
  assert.equal(report.hasTransactions, true);
  assert.equal(report.hasEntriesInPeriod, true);
  assert.equal(report.hasReportActivity, false);
});

test("filters entries by inclusive date range and rejects reversed ranges", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("before", "2019-12-31", [
      { code: "1001", debit: 50_000, credit: 0 },
      { code: "4001", debit: 0, credit: 50_000 },
    ]),
    ...makeEntryRows("start", "2020-01-01", [
      { code: "1001", debit: 10_000, credit: 0 },
      { code: "4001", debit: 0, credit: 10_000 },
    ]),
    ...makeEntryRows("end", "2020-01-10", [
      { code: "1001", debit: 20_000, credit: 0 },
      { code: "4001", debit: 0, credit: 20_000 },
    ]),
    ...makeEntryRows("end-expense", "2020-01-10", [
      { code: "5101", debit: 5_000, credit: 0 },
      { code: "1001", debit: 0, credit: 5_000 },
    ]),
    ...makeEntryRows("after", "2020-01-11", [
      { code: "1001", debit: 40_000, credit: 0 },
      { code: "4001", debit: 0, credit: 40_000 },
    ]),
  ]);

  const inRange = buildIncomeStatement({
    ledger,
    from: "2020-01-01",
    to: "2020-01-10",
  });

  assert.equal(inRange.salesRevenue, 30_000);
  assert.equal(inRange.businessExpenses, 5_000);
  assert.equal(inRange.totalExpenses, 5_000);
  assert.equal(inRange.purchases, 0);
  assert.equal(inRange.preliminaryResult, 25_000);
  assert.equal(inRange.hasEntriesInPeriod, true);
  assert.equal(inRange.hasReportActivity, true);

  const noEntries = buildIncomeStatement({
    ledger,
    from: "2020-01-02",
    to: "2020-01-09",
  });

  assert.equal(noEntries.salesRevenue, 0);
  assert.equal(noEntries.totalRevenue, 0);
  assert.equal(noEntries.hasEntriesInPeriod, false);
  assert.equal(noEntries.hasReportActivity, false);

  const reversed = resolveIncomeStatementPeriod({
    from: "2020-01-10",
    to: "2020-01-01",
  });

  assert.equal(reversed.ok, false);

  if (!reversed.ok) {
    assert.match(reversed.message, /on or before/);
  }

  assert.throws(
    () =>
      buildIncomeStatement({
        ledger,
        from: "2020-01-10",
        to: "2020-01-01",
      }),
    ValidationError,
  );

  const today = getTodayBusinessDateInput();
  assert.deepEqual(resolveIncomeStatementPeriod(), {
    ok: true,
    from: `${today.slice(0, 8)}01`,
    to: today,
  });
  assert.deepEqual(resolveIncomeStatementPeriod({ to: "2020-03-15" }), {
    ok: true,
    from: "2020-03-01",
    to: "2020-03-15",
  });
  assert.deepEqual(
    resolveIncomeStatementPeriod({
      from: "2020-03-02",
      to: "2020-03-10",
    }),
    { ok: true, from: "2020-03-02", to: "2020-03-10" },
  );
  assert.deepEqual(
    resolveIncomeStatementPeriod({
      from: "2020-02-30",
      to: "2020-03-15",
    }),
    { ok: true, from: "2020-03-01", to: "2020-03-15" },
  );
});

let db: (typeof import("@/db"))["db"];
let initializeBusinessAccounts: (typeof import("@/libs/accounts"))["initializeBusinessAccounts"];
let recordOpeningBalances: (typeof import("@/services/opening-balance"))["recordOpeningBalances"];
let recordTransaction: (typeof import("@/services/transaction"))["recordTransaction"];
let getIncomeStatementByOwner: (typeof import("@/services/income-statement"))["getIncomeStatementByOwner"];

before(async () => {
  process.env.BOOKKEEPER_DB_URL = "file::memory:";
  process.env.BOOKKEEPER_DB_AUTHTOKEN = "";

  const dbModule = await import("@/db");
  const accountsLib = await import("@/libs/accounts");
  const openingBalanceService = await import("@/services/opening-balance");
  const transactionService = await import("@/services/transaction");
  const incomeStatementService = await import("@/services/income-statement");
  const { migrate } = await import("drizzle-orm/libsql/migrator");

  db = dbModule.db;
  initializeBusinessAccounts = accountsLib.initializeBusinessAccounts;
  recordOpeningBalances = openingBalanceService.recordOpeningBalances;
  recordTransaction = transactionService.recordTransaction;
  getIncomeStatementByOwner = incomeStatementService.getIncomeStatementByOwner;

  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
});

let sequence = 0;

async function setupBusiness(prefix = "income") {
  sequence += 1;
  const userId = `${prefix}-user-${sequence}`;
  const businessId = `${prefix}-business-${sequence}`;

  await db.insert(users).values({
    id: userId,
    name: "Income Statement Test User",
    email: `${userId}@example.com`,
    passwordHash: "not-used-in-test",
  });
  await db.insert(businesses).values({
    id: businessId,
    ownerId: userId,
    name: "Income Statement Test Business",
  });
  await initializeBusinessAccounts(businessId);

  return { userId, businessId };
}

test("service report covers cash and credit sales, returns, and expenses and excludes balance sheet movements", async () => {
  const { businessId, userId } = await setupBusiness("income");

  const opening = await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "1000",
      bank: "500",
      customers: [{ name: "Ada", amount: "200" }],
    },
    userId,
  );
  const customerId = opening.customers[0].id;

  await recordTransaction(
    {
      businessId,
      description: "Cash sale",
      amount: 50_000,
      scenario: "cash_sale",
      paymentMethod: "cash",
      transactionDate: day("2020-01-02"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Credit sale",
      amount: 30_000,
      scenario: "credit_sale",
      customerId,
      transactionDate: day("2020-01-03"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Sales return",
      amount: 5_000,
      scenario: "sales_return",
      paymentMethod: "cash",
      transactionDate: day("2020-01-04"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Customer repayment",
      amount: 10_000,
      scenario: "customer_debt_repayment",
      paymentMethod: "cash",
      customerId,
      transactionDate: day("2020-01-05"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Owner investment",
      amount: 100_000,
      scenario: "owner_investment",
      paymentMethod: "bank",
      transactionDate: day("2020-01-06"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Owner withdrawal",
      amount: 5_000,
      scenario: "owner_withdrawal",
      paymentMethod: "cash",
      transactionDate: day("2020-01-07"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Business expense",
      amount: 12_000,
      scenario: "business_expense",
      paymentMethod: "bank",
      transactionDate: day("2020-01-08"),
      source: "manual",
    },
    userId,
  );

  // A transaction without a journal entry is not posted and must not appear.
  await db.insert(transactions).values({
    businessId,
    description: "Unposted expense",
    amount: 999_999,
    type: "expense",
    transactionDate: day("2020-01-09"),
    source: "manual",
  });

  const report = await getIncomeStatementByOwner({
    userId,
    businessId,
    from: "2020-01-01",
    to: "2020-01-31",
  });

  assert.ok(report);
  assert.equal(report.business.id, businessId);
  assert.equal(report.business.name, "Income Statement Test Business");
  assert.equal(report.from, "2020-01-01");
  assert.equal(report.to, "2020-01-31");
  assert.equal(report.salesRevenue, 80_000);
  assert.equal(report.salesReturns, 5_000);
  assert.equal(report.netRevenue, 75_000);
  assert.equal(report.totalRevenue, 75_000);
  assert.equal(report.businessExpenses, 12_000);
  assert.equal(report.otherExpenseLines.length, 0);
  assert.equal(report.totalExpenses, 12_000);
  assert.equal(report.purchases, 0);
  assert.equal(report.purchaseReturns, 0);
  assert.equal(report.netPurchases, 0);
  assert.equal(report.preliminaryResult, 63_000);
  assert.equal(report.hasTransactions, true);
  assert.equal(report.hasEntriesInPeriod, true);
  assert.equal(report.hasReportActivity, true);

  const early = await getIncomeStatementByOwner({
    userId,
    businessId,
    from: "2020-01-02",
    to: "2020-01-03",
  });

  assert.ok(early);
  assert.equal(early.salesRevenue, 80_000);
  assert.equal(early.salesReturns, 0);
  assert.equal(early.businessExpenses, 0);
  assert.equal(early.totalExpenses, 0);
  assert.equal(early.preliminaryResult, 80_000);

  const later = await getIncomeStatementByOwner({
    userId,
    businessId,
    from: "2020-01-09",
    to: "2020-01-31",
  });

  assert.ok(later);
  assert.equal(later.hasTransactions, true);
  assert.equal(later.hasEntriesInPeriod, false);
  assert.equal(later.hasReportActivity, false);
  assert.equal(later.totalRevenue, 0);
  assert.equal(later.totalExpenses, 0);

  const openingOnly = await getIncomeStatementByOwner({
    userId,
    businessId,
    from: "2020-01-01",
    to: "2020-01-01",
  });

  assert.ok(openingOnly);
  assert.equal(openingOnly.hasEntriesInPeriod, true);
  assert.equal(openingOnly.hasReportActivity, false);
  assert.equal(openingOnly.totalRevenue, 0);
  assert.equal(openingOnly.totalExpenses, 0);
  assert.equal(openingOnly.netPurchases, 0);
  assert.equal(openingOnly.preliminaryResult, 0);

  const unauthorized = await getIncomeStatementByOwner({
    userId: "someone-else",
    businessId,
    from: "2020-01-01",
    to: "2020-01-31",
  });

  assert.equal(unauthorized, null);

  await assert.rejects(
    getIncomeStatementByOwner({
      userId,
      businessId,
      from: "2020-01-31",
      to: "2020-01-01",
    }),
    ValidationError,
  );
});

test("service report separates purchases and purchase returns from ordinary expenses and reports a negative preliminary result", async () => {
  const { businessId, userId } = await setupBusiness("purchases");
  const [supplier] = await db
    .insert(suppliers)
    .values({ businessId, name: "Acme Supplies" })
    .returning();

  await recordTransaction(
    {
      businessId,
      description: "Cash sale",
      amount: 40_000,
      scenario: "cash_sale",
      paymentMethod: "cash",
      transactionDate: day("2020-02-01"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Cash purchase",
      amount: 25_000,
      scenario: "cash_purchase",
      paymentMethod: "cash",
      transactionDate: day("2020-02-02"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Credit purchase",
      amount: 15_000,
      scenario: "credit_purchase",
      supplierId: supplier.id,
      transactionDate: day("2020-02-03"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Purchase return",
      amount: 5_000,
      scenario: "purchase_return",
      supplierId: supplier.id,
      transactionDate: day("2020-02-04"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Supplier payment",
      amount: 10_000,
      scenario: "supplier_debt_payment",
      paymentMethod: "bank",
      supplierId: supplier.id,
      transactionDate: day("2020-02-05"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Business expense",
      amount: 35_000,
      scenario: "business_expense",
      paymentMethod: "bank",
      transactionDate: day("2020-02-06"),
      source: "manual",
    },
    userId,
  );

  const report = await getIncomeStatementByOwner({
    userId,
    businessId,
    from: "2020-02-01",
    to: "2020-02-29",
  });

  assert.ok(report);
  assert.equal(report.salesRevenue, 40_000);
  assert.equal(report.totalRevenue, 40_000);
  assert.equal(report.otherRevenueLines.length, 0);
  assert.equal(report.businessExpenses, 35_000);
  assert.equal(report.otherExpenseLines.length, 0);
  assert.equal(report.otherExpensesTotal, 0);
  assert.equal(report.totalExpenses, 35_000);
  assert.equal(report.purchases, 40_000);
  assert.equal(report.purchaseReturns, 5_000);
  assert.equal(report.netPurchases, 35_000);
  assert.equal(report.preliminaryResult, -30_000);
  assert.equal("netProfit" in report, false);
  assert.equal("result" in report, false);
});

test("service report returns zero totals for a business with no transactions", async () => {
  const { businessId, userId } = await setupBusiness("empty-income");
  const report = await getIncomeStatementByOwner({
    userId,
    businessId,
    from: "2020-01-01",
    to: "2020-01-31",
  });

  assert.ok(report);
  assert.equal(report.hasTransactions, false);
  assert.equal(report.hasEntriesInPeriod, false);
  assert.equal(report.hasReportActivity, false);
  assert.equal(report.salesRevenue, 0);
  assert.equal(report.totalRevenue, 0);
  assert.equal(report.totalExpenses, 0);
  assert.equal(report.netPurchases, 0);
  assert.equal(report.preliminaryResult, 0);
  assert.equal(report.totalAccounts, ACCOUNTS.length);
});
