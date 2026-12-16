import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  businesses,
  transactions,
  users,
} from "@/db/schema";
import {
  getTodayBusinessDateInput,
  parseBusinessDate,
} from "@/libs/business-date";
import {
  buildGeneralLedger,
  type GeneralLedgerAccount,
  type GeneralLedgerLineRow,
} from "@/libs/general-ledger";
import {
  buildTrialBalance,
  resolveTrialBalanceAsOfDate,
} from "@/libs/trial-balance";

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

function rowByCode(
  rows: ReturnType<typeof buildTrialBalance>["rows"],
  code: string,
) {
  return rows.find((row) => row.code === code);
}

test("builds a balanced trial balance for debit-normal and credit-normal accounts", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("capital", "2020-01-01", [
      { code: "1001", debit: 100_000, credit: 0 },
      { code: "3001", debit: 0, credit: 100_000 },
    ]),
    ...makeEntryRows("sale", "2020-01-02", [
      { code: "1001", debit: 30_000, credit: 0 },
      { code: "4001", debit: 0, credit: 30_000 },
    ]),
    ...makeEntryRows("expense", "2020-01-03", [
      { code: "5101", debit: 10_000, credit: 0 },
      { code: "1001", debit: 0, credit: 10_000 },
    ]),
  ]);
  const report = buildTrialBalance({ ledger, asOf: "2020-01-03" });

  assert.equal(report.isBalanced, true);
  assert.equal(report.totalDebits, 130_000);
  assert.equal(report.totalCredits, 130_000);
  assert.equal(report.totalAccounts, ACCOUNTS.length);
  assert.deepEqual(
    report.rows.map((row) => row.code),
    ["1001", "3001", "4001", "5101"],
  );
  assert.deepEqual(rowByCode(report.rows, "1001"), {
    accountId: "acc-cash",
    code: "1001",
    name: "Cash",
    type: "asset",
    normalBalance: "debit",
    debitBalance: 120_000,
    creditBalance: 0,
  });
  assert.equal(rowByCode(report.rows, "4001")?.creditBalance, 30_000);
  assert.equal(rowByCode(report.rows, "4001")?.debitBalance, 0);
  assert.equal(rowByCode(report.rows, "5101")?.debitBalance, 10_000);
  assert.equal(rowByCode(report.rows, "3001")?.creditBalance, 100_000);
});

test("includes opening balances and multiple transactions in closing balances", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("opening", "2019-12-31", [
      { code: "1001", debit: 50_000, credit: 0 },
      { code: "3001", debit: 0, credit: 50_000 },
    ]),
    ...makeEntryRows("sale-1", "2020-01-02", [
      { code: "1001", debit: 20_000, credit: 0 },
      { code: "4001", debit: 0, credit: 20_000 },
    ]),
    ...makeEntryRows("sale-2", "2020-01-05", [
      { code: "1001", debit: 15_000, credit: 0 },
      { code: "4001", debit: 0, credit: 15_000 },
    ]),
    ...makeEntryRows("expense", "2020-01-06", [
      { code: "5101", debit: 5_000, credit: 0 },
      { code: "1001", debit: 0, credit: 5_000 },
    ]),
  ]);
  const report = buildTrialBalance({ ledger, asOf: "2020-01-31" });

  assert.equal(rowByCode(report.rows, "1001")?.debitBalance, 80_000);
  assert.equal(rowByCode(report.rows, "4001")?.creditBalance, 35_000);
  assert.equal(rowByCode(report.rows, "3001")?.creditBalance, 50_000);
  assert.equal(rowByCode(report.rows, "5101")?.debitBalance, 5_000);
  assert.equal(report.totalDebits, 85_000);
  assert.equal(report.totalCredits, 85_000);
  assert.equal(report.isBalanced, true);
});

test("places contra accounts in their actual debit or credit column", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("sale", "2020-01-01", [
      { code: "1001", debit: 100_000, credit: 0 },
      { code: "4001", debit: 0, credit: 100_000 },
    ]),
    ...makeEntryRows("sales-return", "2020-01-02", [
      { code: "4002", debit: 25_000, credit: 0 },
      { code: "1001", debit: 0, credit: 25_000 },
    ]),
    ...makeEntryRows("purchase-return", "2020-01-03", [
      { code: "1001", debit: 10_000, credit: 0 },
      { code: "5002", debit: 0, credit: 10_000 },
    ]),
    ...makeEntryRows("bank-overdraft", "2020-01-04", [
      { code: "5101", debit: 15_000, credit: 0 },
      { code: "1002", debit: 0, credit: 15_000 },
    ]),
    ...makeEntryRows("capital-debit", "2020-01-05", [
      { code: "3001", debit: 5_000, credit: 0 },
      { code: "1001", debit: 0, credit: 5_000 },
    ]),
  ]);
  const report = buildTrialBalance({ ledger, asOf: "2020-01-05" });

  assert.equal(rowByCode(report.rows, "4002")?.debitBalance, 25_000);
  assert.equal(rowByCode(report.rows, "4002")?.creditBalance, 0);
  assert.equal(rowByCode(report.rows, "5002")?.debitBalance, 0);
  assert.equal(rowByCode(report.rows, "5002")?.creditBalance, 10_000);
  assert.equal(rowByCode(report.rows, "1002")?.debitBalance, 0);
  assert.equal(rowByCode(report.rows, "1002")?.creditBalance, 15_000);
  assert.equal(rowByCode(report.rows, "3001")?.debitBalance, 5_000);
  assert.equal(rowByCode(report.rows, "3001")?.creditBalance, 0);
  assert.equal(rowByCode(report.rows, "1001")?.debitBalance, 80_000);
  assert.equal(report.totalDebits, 125_000);
  assert.equal(report.totalCredits, 125_000);
  assert.equal(report.isBalanced, true);
});

test("filters entries by as-of date including entries on the selected date", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("before", "2026-12-09", [
      { code: "1001", debit: 10_000, credit: 0 },
      { code: "4001", debit: 0, credit: 10_000 },
    ]),
    ...makeEntryRows("on-date", "2026-12-10", [
      { code: "1001", debit: 5_000, credit: 0 },
      { code: "4001", debit: 0, credit: 5_000 },
    ]),
    ...makeEntryRows("after", "2026-12-11", [
      { code: "1001", debit: 7_000, credit: 0 },
      { code: "4001", debit: 0, credit: 7_000 },
    ]),
  ]);

  const onDate = buildTrialBalance({ ledger, asOf: "2026-12-10" });
  assert.equal(rowByCode(onDate.rows, "1001")?.debitBalance, 15_000);
  assert.equal(rowByCode(onDate.rows, "4001")?.creditBalance, 15_000);
  assert.equal(onDate.hasEntriesAsOf, true);

  const before = buildTrialBalance({ ledger, asOf: "2026-12-09" });
  assert.equal(rowByCode(before.rows, "1001")?.debitBalance, 10_000);
  assert.equal(rowByCode(before.rows, "4001")?.creditBalance, 10_000);

  const earlier = buildTrialBalance({ ledger, asOf: "2026-12-08" });
  assert.equal(earlier.rows.length, 0);
  assert.equal(earlier.totalDebits, 0);
  assert.equal(earlier.totalCredits, 0);
  assert.equal(earlier.isBalanced, true);
  assert.equal(earlier.hasTransactions, true);
  assert.equal(earlier.hasEntriesAsOf, false);

  assert.equal(
    resolveTrialBalanceAsOfDate("2026-12-10"),
    "2026-12-10",
  );
  assert.equal(
    resolveTrialBalanceAsOfDate("2026-02-30"),
    getTodayBusinessDateInput(),
  );
  assert.equal(
    resolveTrialBalanceAsOfDate(null),
    getTodayBusinessDateInput(),
  );
});

test("hides zero-balance accounts by default and shows them when requested", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("sale", "2020-01-01", [
      { code: "1001", debit: 40_000, credit: 0 },
      { code: "4001", debit: 0, credit: 40_000 },
    ]),
  ]);

  const hidden = buildTrialBalance({ ledger, asOf: "2020-01-01" });
  assert.deepEqual(
    hidden.rows.map((row) => row.code),
    ["1001", "4001"],
  );
  assert.equal(rowByCode(hidden.rows, "1002"), undefined);
  assert.equal(hidden.totalAccounts, ACCOUNTS.length);
  assert.equal(hidden.totalDebits, 40_000);
  assert.equal(hidden.totalCredits, 40_000);

  const shown = buildTrialBalance({
    ledger,
    asOf: "2020-01-01",
    includeZeroBalances: true,
  });
  assert.equal(shown.rows.length, ACCOUNTS.length);
  assert.deepEqual(rowByCode(shown.rows, "1002"), {
    accountId: "acc-bank",
    code: "1002",
    name: "Bank",
    type: "asset",
    normalBalance: "debit",
    debitBalance: 0,
    creditBalance: 0,
  });
  assert.equal(shown.totalDebits, hidden.totalDebits);
  assert.equal(shown.totalCredits, hidden.totalCredits);

  const nettedLedger = ledgerWith([
    ...makeEntryRows("in", "2020-01-01", [
      { code: "1001", debit: 10_000, credit: 0 },
      { code: "4001", debit: 0, credit: 10_000 },
    ]),
    ...makeEntryRows("out", "2020-01-02", [
      { code: "4001", debit: 10_000, credit: 0 },
      { code: "1001", debit: 0, credit: 10_000 },
    ]),
  ]);
  const netted = buildTrialBalance({ ledger: nettedLedger, asOf: "2020-01-02" });
  assert.equal(netted.rows.length, 0);
  assert.equal(netted.totalDebits, 0);
  assert.equal(netted.totalCredits, 0);
});

test("reports not balanced when journal data is unbalanced", () => {
  const ledger = ledgerWith([
    ...makeEntryRows("unbalanced", "2020-01-01", [
      { code: "1001", debit: 100_000, credit: 0 },
      { code: "3001", debit: 0, credit: 90_000 },
    ]),
  ]);
  const report = buildTrialBalance({ ledger, asOf: "2020-01-01" });

  assert.equal(report.totalDebits, 100_000);
  assert.equal(report.totalCredits, 90_000);
  assert.equal(report.isBalanced, false);
  assert.equal(
    Math.abs(report.totalDebits - report.totalCredits),
    10_000,
  );
});

let db: (typeof import("@/db"))["db"];
let initializeBusinessAccounts: (typeof import("@/libs/accounts"))["initializeBusinessAccounts"];
let recordOpeningBalances: (typeof import("@/services/opening-balance"))["recordOpeningBalances"];
let recordTransaction: (typeof import("@/services/transaction"))["recordTransaction"];
let getTrialBalanceByOwner: (typeof import("@/services/trial-balance"))["getTrialBalanceByOwner"];

before(async () => {
  process.env.BOOKKEEPER_DB_URL = "file::memory:";
  process.env.BOOKKEEPER_DB_AUTHTOKEN = "";

  const dbModule = await import("@/db");
  const accountsLib = await import("@/libs/accounts");
  const openingBalanceService = await import("@/services/opening-balance");
  const transactionService = await import("@/services/transaction");
  const trialBalanceService = await import("@/services/trial-balance");
  const { migrate } = await import("drizzle-orm/libsql/migrator");

  db = dbModule.db;
  initializeBusinessAccounts = accountsLib.initializeBusinessAccounts;
  recordOpeningBalances = openingBalanceService.recordOpeningBalances;
  recordTransaction = transactionService.recordTransaction;
  getTrialBalanceByOwner = trialBalanceService.getTrialBalanceByOwner;

  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
});

let sequence = 0;

async function setupBusiness(prefix = "trial") {
  sequence += 1;
  const userId = `${prefix}-user-${sequence}`;
  const businessId = `${prefix}-business-${sequence}`;

  await db.insert(users).values({
    id: userId,
    name: "Trial Balance Test User",
    email: `${userId}@example.com`,
    passwordHash: "not-used-in-test",
  });
  await db.insert(businesses).values({
    id: businessId,
    ownerId: userId,
    name: "Trial Balance Test Business",
  });
  await initializeBusinessAccounts(businessId);

  return { userId, businessId };
}

test("service report includes opening balances, posted entries, and as-of filtering", async () => {
  const { businessId, userId } = await setupBusiness();

  await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "1000",
      bank: "500",
      customers: [{ name: "Alice", amount: "200" }],
      suppliers: [{ name: "Acme", amount: "100" }],
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Cash sale",
      amount: 30_000,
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
      description: "Business expense",
      amount: 5_000,
      scenario: "business_expense",
      paymentMethod: "cash",
      transactionDate: day("2020-01-03"),
      source: "manual",
    },
    userId,
  );

  await recordTransaction(
    {
      businessId,
      description: "Future sale",
      amount: 40_000,
      scenario: "cash_sale",
      paymentMethod: "cash",
      transactionDate: day("2020-02-01"),
      source: "manual",
    },
    userId,
  );

  // A transaction without a journal entry is not posted and must not appear.
  await db.insert(transactions).values({
    businessId,
    description: "Unposted sale",
    amount: 99_999,
    type: "sale",
    transactionDate: day("2020-01-02"),
    source: "manual",
  });

  const january = await getTrialBalanceByOwner({
    userId,
    businessId,
    asOf: "2020-01-31",
  });

  assert.ok(january);
  assert.equal(january.business.id, businessId);
  assert.equal(january.isBalanced, true);
  assert.equal(january.totalDebits, 200_000);
  assert.equal(january.totalCredits, 200_000);
  assert.equal(rowByCode(january.rows, "1001")?.debitBalance, 125_000);
  assert.equal(rowByCode(january.rows, "1002")?.debitBalance, 50_000);
  assert.equal(rowByCode(january.rows, "1101")?.debitBalance, 20_000);
  assert.equal(rowByCode(january.rows, "2001")?.creditBalance, 10_000);
  assert.equal(rowByCode(january.rows, "3001")?.creditBalance, 160_000);
  assert.equal(rowByCode(january.rows, "4001")?.creditBalance, 30_000);
  assert.equal(rowByCode(january.rows, "5101")?.debitBalance, 5_000);
  assert.equal(rowByCode(january.rows, "5002"), undefined);

  const withZeros = await getTrialBalanceByOwner({
    userId,
    businessId,
    asOf: "2020-01-31",
    includeZeroBalances: true,
  });

  assert.ok(withZeros);
  assert.equal(withZeros.rows.length, january.totalAccounts);
  const zeroRow = rowByCode(withZeros.rows, "5002");
  assert.ok(zeroRow);
  assert.equal(zeroRow.name, "Purchase Returns");
  assert.equal(zeroRow.type, "expense");
  assert.equal(zeroRow.normalBalance, "credit");
  assert.equal(zeroRow.debitBalance, 0);
  assert.equal(zeroRow.creditBalance, 0);

  const openingOnly = await getTrialBalanceByOwner({
    userId,
    businessId,
    asOf: "2020-01-01",
  });

  assert.ok(openingOnly);
  assert.equal(openingOnly.isBalanced, true);
  assert.equal(openingOnly.totalDebits, 170_000);
  assert.equal(openingOnly.totalCredits, 170_000);
  assert.equal(rowByCode(openingOnly.rows, "4001"), undefined);
  assert.equal(rowByCode(openingOnly.rows, "1001")?.debitBalance, 100_000);

  const unauthorized = await getTrialBalanceByOwner({
    userId: "someone-else",
    businessId,
    asOf: "2020-01-31",
  });

  assert.equal(unauthorized, null);
});

test("service report returns empty totals for a business with no transactions", async () => {
  const { businessId, userId } = await setupBusiness("empty-trial");
  const report = await getTrialBalanceByOwner({
    userId,
    businessId,
    asOf: "2020-01-31",
  });

  assert.ok(report);
  assert.equal(report.hasTransactions, false);
  assert.equal(report.hasEntriesAsOf, false);
  assert.equal(report.rows.length, 0);
  assert.equal(report.totalDebits, 0);
  assert.equal(report.totalCredits, 0);
  assert.equal(report.isBalanced, true);
});
