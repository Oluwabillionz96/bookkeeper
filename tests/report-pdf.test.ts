import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { PDFDocument } from "pdf-lib";

import { businesses, users } from "@/db/schema";
import { parseBusinessDate } from "@/libs/business-date";
import type { CashBook, CashBookEntry } from "@/libs/cash-book";
import {
  buildCashBookPdfDocument,
  buildTrialBalancePdfDocument,
} from "@/libs/pdf/document-model";
import { renderReportPdf } from "@/libs/pdf/render-pdf";
import type { TrialBalance } from "@/libs/trial-balance";

import {
  extractPdfText,
  normalizePdfText,
} from "./helpers/pdf-text";

function day(value: string) {
  const date = parseBusinessDate(value);

  if (!date) {
    throw new Error(`Invalid test date: ${value}`);
  }

  return date;
}

async function readPdfText(buffer: Uint8Array) {
  return normalizePdfText(await extractPdfText(buffer));
}

function assertPdfSignature(buffer: Uint8Array) {
  assert.equal(Buffer.from(buffer.slice(0, 4)).toString("utf8"), "%PDF");
}

test("trial balance PDF shows totals, Naira amounts, and Not balanced status", async () => {
  const report: TrialBalance = {
    business: { id: "balance-business", name: "Balance Test Business" },
    asOf: "2020-01-31",
    rows: [
      {
        accountId: "acc-cash",
        code: "1001",
        name: "Cash",
        type: "asset",
        normalBalance: "debit",
        debitBalance: 150_000,
        creditBalance: 0,
      },
      {
        accountId: "acc-capital",
        code: "3001",
        name: "Owner's Capital",
        type: "equity",
        normalBalance: "credit",
        debitBalance: 0,
        creditBalance: 120_000,
      },
    ],
    totalDebits: 150_000,
    totalCredits: 120_000,
    isBalanced: false,
    totalAccounts: 2,
    hasTransactions: true,
    hasEntriesAsOf: true,
  };
  const model = buildTrialBalancePdfDocument(report, {
    generatedAt: new Date("2026-12-16T16:30:00.000Z"),
  });
  const buffer = await renderReportPdf(model);

  assertPdfSignature(buffer);

  const text = await readPdfText(buffer);

  assert.match(text, /Balance Test Business/);
  assert.match(text, /Trial Balance/);
  assert.match(text, /As of 31 Jan 2020/);
  assert.match(text, /Total debit balances/);
  assert.match(text, /Total credit balances/);
  assert.match(text, /₦1,500\.00/);
  assert.match(text, /₦1,200\.00/);
  assert.match(text, /Not balanced/);
  assert.match(text, /difference is ₦300\.00/);
  assert.match(text, /1001/);
  assert.match(text, /Cash/);
});

test("large PDF tables continue across pages without cutting off rows", async () => {
  const entries: CashBookEntry[] = Array.from({ length: 80 }, (_, index) => {
    const rowNumber = String(index + 1).padStart(3, "0");

    return {
      id: `entry-${rowNumber}`,
      journalEntryId: `journal-${rowNumber}`,
      transactionId: `transaction-${rowNumber}`,
      transactionDate: new Date(Date.UTC(2020, 0, (index % 28) + 1)),
      description: `Row ${rowNumber} long description to check wrapping across pages`,
      paymentAccount: index % 2 === 0 ? "cash" : "bank",
      moneyReceived: index % 3 === 0 ? 10_000 : 0,
      moneyPaid: index % 3 === 0 ? 0 : 5_000,
      runningBalance: 100_000 + index * 1000,
    };
  });
  const report: CashBook = {
    business: { id: "multi-page-business", name: "Multi Page Test Business" },
    openingBalance: { cash: 100_000, bank: 50_000 },
    closingBalance: { cash: 200_000, bank: 100_000 },
    entries,
  };
  const totals = entries.reduce(
    (sum, entry) => ({
      moneyReceived: sum.moneyReceived + entry.moneyReceived,
      moneyPaid: sum.moneyPaid + entry.moneyPaid,
    }),
    { moneyReceived: 0, moneyPaid: 0 },
  );
  const model = buildCashBookPdfDocument({
    report,
    entries,
    totals,
    filters: {
      from: "2020-01-01",
      to: "2020-01-31",
      account: "all",
      money: "all",
    },
    generatedAt: new Date("2026-12-16T16:30:00.000Z"),
  });
  const buffer = await renderReportPdf(model);
  const doc = await PDFDocument.load(buffer);
  const pageCount = doc.getPageCount();
  const text = await readPdfText(buffer);

  assert.ok(pageCount > 1);
  assert.match(text, new RegExp(`Page 1 of ${pageCount}`));
  assert.match(text, new RegExp(`Page ${pageCount} of ${pageCount}`));
  assert.ok((text.match(/Description/g) ?? []).length >= 2);

  for (let row = 1; row <= 80; row += 1) {
    assert.match(text, new RegExp(`Row ${String(row).padStart(3, "0")}`));
  }
});

let db: (typeof import("@/db"))["db"];
let initializeBusinessAccounts: (typeof import("@/libs/accounts"))["initializeBusinessAccounts"];
let recordOpeningBalances: (typeof import("@/services/opening-balance"))["recordOpeningBalances"];
let recordTransaction: (typeof import("@/services/transaction"))["recordTransaction"];
let exportTrialBalancePdfByOwner: (typeof import("@/services/report-pdf"))["exportTrialBalancePdfByOwner"];
let exportIncomeStatementPdfByOwner: (typeof import("@/services/report-pdf"))["exportIncomeStatementPdfByOwner"];
let exportCashBookPdfByOwner: (typeof import("@/services/report-pdf"))["exportCashBookPdfByOwner"];
let exportDebtorsSummaryPdfByOwner: (typeof import("@/services/report-pdf"))["exportDebtorsSummaryPdfByOwner"];
let exportCreditorsSummaryPdfByOwner: (typeof import("@/services/report-pdf"))["exportCreditorsSummaryPdfByOwner"];

before(async () => {
  process.env.BOOKKEEPER_DB_URL = "file::memory:";
  process.env.BOOKKEEPER_DB_AUTHTOKEN = "";

  const dbModule = await import("@/db");
  const accountsLib = await import("@/libs/accounts");
  const openingBalanceService = await import("@/services/opening-balance");
  const transactionService = await import("@/services/transaction");
  const reportPdfService = await import("@/services/report-pdf");
  const { migrate } = await import("drizzle-orm/libsql/migrator");

  db = dbModule.db;
  initializeBusinessAccounts = accountsLib.initializeBusinessAccounts;
  recordOpeningBalances = openingBalanceService.recordOpeningBalances;
  recordTransaction = transactionService.recordTransaction;
  exportTrialBalancePdfByOwner =
    reportPdfService.exportTrialBalancePdfByOwner;
  exportIncomeStatementPdfByOwner =
    reportPdfService.exportIncomeStatementPdfByOwner;
  exportCashBookPdfByOwner = reportPdfService.exportCashBookPdfByOwner;
  exportDebtorsSummaryPdfByOwner =
    reportPdfService.exportDebtorsSummaryPdfByOwner;
  exportCreditorsSummaryPdfByOwner =
    reportPdfService.exportCreditorsSummaryPdfByOwner;

  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
});

let sequence = 0;

async function setupBusiness(prefix = "pdf") {
  sequence += 1;
  const userId = `${prefix}-user-${sequence}`;
  const businessId = `${prefix}-business-${sequence}`;

  await db.insert(users).values({
    id: userId,
    name: "Report PDF Test User",
    email: `${userId}@example.com`,
    passwordHash: "not-used-in-test",
  });
  await db.insert(businesses).values({
    id: businessId,
    ownerId: userId,
    name: "Report PDF Test Business",
  });
  await initializeBusinessAccounts(businessId);

  return { userId, businessId };
}

test("exported PDFs contain report data, selected dates, Naira formatting, and ownership checks", async () => {
  const { businessId, userId } = await setupBusiness("pdf-main");
  const generatedAt = new Date("2026-12-16T16:30:00.000Z");
  const opening = await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "10000",
      bank: "5000",
      customers: [{ name: "Ada", amount: "2000" }],
      suppliers: [{ name: "Acme", amount: "1000" }],
    },
    userId,
  );
  const customerId = opening.customers[0].id;
  const supplierId = opening.suppliers[0].id;

  const transactions = [
    {
      description: "Cash sale January",
      amount: 300_000,
      scenario: "cash_sale",
      paymentMethod: "cash",
      transactionDate: day("2020-01-02"),
    },
    {
      description: "Credit sale January",
      amount: 200_000,
      scenario: "credit_sale",
      customerId,
      transactionDate: day("2020-01-03"),
    },
    {
      description: "Sales return January",
      amount: 50_000,
      scenario: "sales_return",
      paymentMethod: "cash",
      transactionDate: day("2020-01-04"),
    },
    {
      description: "Customer repayment January",
      amount: 100_000,
      scenario: "customer_debt_repayment",
      paymentMethod: "cash",
      customerId,
      transactionDate: day("2020-01-05"),
    },
    {
      description: "Cash purchase January",
      amount: 150_000,
      scenario: "cash_purchase",
      paymentMethod: "cash",
      transactionDate: day("2020-01-06"),
    },
    {
      description: "Credit purchase January",
      amount: 100_000,
      scenario: "credit_purchase",
      supplierId,
      transactionDate: day("2020-01-07"),
    },
    {
      description: "Purchase return January",
      amount: 40_000,
      scenario: "purchase_return",
      supplierId,
      transactionDate: day("2020-01-08"),
    },
    {
      description: "Supplier payment January",
      amount: 60_000,
      scenario: "supplier_debt_payment",
      paymentMethod: "bank",
      supplierId,
      transactionDate: day("2020-01-09"),
    },
    {
      description: "Business expense January",
      amount: 120_000,
      scenario: "business_expense",
      paymentMethod: "bank",
      transactionDate: day("2020-01-10"),
    },
    {
      description: "Cash sale February",
      amount: 400_000,
      scenario: "cash_sale",
      paymentMethod: "cash",
      transactionDate: day("2020-02-01"),
    },
  ] as const;

  for (const transaction of transactions) {
    await recordTransaction(
      {
        businessId,
        ...transaction,
        source: "manual",
      },
      userId,
    );
  }

  const trial = await exportTrialBalancePdfByOwner({
    userId,
    businessId,
    asOf: "2020-01-31",
    generatedAt,
  });

  assert.ok(trial);
  assertPdfSignature(trial.buffer);
  assert.equal(
    trial.filename,
    "report-pdf-test-business-trial-balance-2020-01-31.pdf",
  );

  const trialText = await readPdfText(trial.buffer);

  assert.match(trialText, /Report PDF Test Business/);
  assert.match(trialText, /Trial Balance/);
  assert.match(trialText, /As of 31 Jan 2020/);
  assert.match(trialText, /Currency: Nigerian Naira \(₦\)/);
  assert.match(trialText, /Generated: .* WAT/);
  assert.match(trialText, /Total debit balances/);
  assert.match(trialText, /Total credit balances/);
  assert.match(trialText, /Balanced/);
  assert.doesNotMatch(trialText, /Not balanced/);
  assert.match(trialText, /₦22,400\.00/);
  assert.match(trialText, /1001/);
  assert.match(trialText, /Accounts Receivable/);
  assert.match(trialText, /Page 1 of 1/);

  const openingTrial = await exportTrialBalancePdfByOwner({
    userId,
    businessId,
    asOf: "2020-01-01",
    generatedAt,
  });

  assert.ok(openingTrial);
  const openingTrialText = await readPdfText(openingTrial.buffer);

  assert.match(openingTrialText, /As of 1 Jan 2020/);
  assert.match(openingTrialText, /₦17,000\.00/);
  assert.doesNotMatch(openingTrialText, /₦22,400\.00/);

  const income = await exportIncomeStatementPdfByOwner({
    userId,
    businessId,
    from: "2020-01-01",
    to: "2020-01-31",
    generatedAt,
  });

  assert.ok(income);
  const incomeText = await readPdfText(income.buffer);

  assert.match(incomeText, /Income Statement/);
  assert.match(incomeText, /For the period 1 Jan 2020 – 31 Jan 2020/);
  assert.match(incomeText, /Sales Revenue/);
  assert.match(incomeText, /Sales Returns/);
  assert.match(incomeText, /Net revenue/);
  assert.match(incomeText, /Purchases \(inventory cost not adjusted\)/);
  assert.match(incomeText, /Purchase Returns/);
  assert.match(incomeText, /Net purchases/);
  assert.match(incomeText, /Business Expenses/);
  assert.match(incomeText, /Preliminary financial result/);
  assert.doesNotMatch(incomeText, /Net Profit/);
  assert.match(
    incomeText,
    /Inventory and Cost of Goods Sold adjustments are not included/,
  );
  assert.match(incomeText, /not a final net profit or loss/);
  assert.match(incomeText, /₦5,000\.00/);
  assert.match(incomeText, /₦4,500\.00/);
  assert.match(incomeText, /₦2,500\.00/);
  assert.match(incomeText, /₦2,100\.00/);
  assert.match(incomeText, /₦1,200\.00/);

  const februaryIncome = await exportIncomeStatementPdfByOwner({
    userId,
    businessId,
    from: "2020-02-01",
    to: "2020-02-29",
    generatedAt,
  });

  assert.ok(februaryIncome);
  const februaryIncomeText = await readPdfText(februaryIncome.buffer);

  assert.match(februaryIncomeText, /For the period 1 Feb 2020 – 29 Feb 2020/);
  assert.match(februaryIncomeText, /₦4,000\.00/);
  assert.doesNotMatch(februaryIncomeText, /₦5,000\.00/);

  const cashBook = await exportCashBookPdfByOwner({
    userId,
    businessId,
    filters: {
      from: "2020-01-01",
      to: "2020-01-31",
      account: "all",
      money: "all",
    },
    generatedAt,
  });

  assert.ok(cashBook);
  const cashText = await readPdfText(cashBook.buffer);

  assert.match(cashText, /Cash Book/);
  assert.match(cashText, /For the period 1 Jan 2020 – 31 Jan 2020/);
  assert.match(cashText, /Opening cash/);
  assert.match(cashText, /₦10,000\.00/);
  assert.match(cashText, /Opening bank/);
  assert.match(cashText, /Closing cash/);
  assert.match(cashText, /Closing bank/);
  assert.match(cashText, /Money received/);
  assert.match(cashText, /Money paid/);
  assert.match(cashText, /Cash sale January/);
  assert.match(cashText, /Business expense January/);
  assert.doesNotMatch(cashText, /Cash sale February/);
  assert.match(cashText, /₦4,000\.00/);
  assert.match(cashText, /₦3,800\.00/);
  assert.match(cashText, /₦16,000\.00/);
  assert.match(cashText, /₦3,200\.00/);

  const cashReceived = await exportCashBookPdfByOwner({
    userId,
    businessId,
    filters: {
      from: "2020-01-01",
      to: "2020-01-31",
      account: "cash",
      money: "received",
    },
    generatedAt,
  });

  assert.ok(cashReceived);
  const cashReceivedText = await readPdfText(cashReceived.buffer);

  assert.match(cashReceivedText, /Account: Cash only/);
  assert.match(cashReceivedText, /Money: Received only/);
  assert.match(cashReceivedText, /Cash sale January/);
  assert.match(cashReceivedText, /Customer repayment January/);
  assert.doesNotMatch(cashReceivedText, /Business expense January/);
  assert.doesNotMatch(cashReceivedText, /Supplier payment January/);

  const debtors = await exportDebtorsSummaryPdfByOwner({
    userId,
    businessId,
    filters: {
      from: "2020-01-01",
      to: "2020-01-31",
      customer: "all",
      status: "all",
    },
    generatedAt,
  });

  assert.ok(debtors);
  const debtorsText = await readPdfText(debtors.buffer);

  assert.match(debtorsText, /Debtors Summary/);
  assert.match(debtorsText, /For the period 1 Jan 2020 – 31 Jan 2020/);
  assert.match(debtorsText, /Customer balances/);
  assert.match(debtorsText, /Ada/);
  assert.match(debtorsText, /Outstanding balance/);
  assert.match(debtorsText, /Total receivables/);
  assert.match(debtorsText, /₦3,000\.00/);
  assert.match(debtorsText, /Page 1 of 1/);

  const creditors = await exportCreditorsSummaryPdfByOwner({
    userId,
    businessId,
    filters: {
      from: "2020-01-01",
      to: "2020-01-31",
      supplier: "all",
      status: "all",
    },
    generatedAt,
  });

  assert.ok(creditors);
  const creditorsText = await readPdfText(creditors.buffer);

  assert.match(creditorsText, /Creditors Summary/);
  assert.match(creditorsText, /For the period 1 Jan 2020 – 31 Jan 2020/);
  assert.match(creditorsText, /Supplier balances/);
  assert.match(creditorsText, /Acme/);
  assert.match(creditorsText, /Outstanding balance/);
  assert.match(creditorsText, /Total payables/);
  assert.match(creditorsText, /₦1,000\.00/);
  assert.match(creditorsText, /Page 1 of 1/);

  const outsiderId = "someone-else";

  assert.equal(
    await exportTrialBalancePdfByOwner({
      userId: outsiderId,
      businessId,
      asOf: "2020-01-31",
    }),
    null,
  );
  assert.equal(
    await exportIncomeStatementPdfByOwner({
      userId: outsiderId,
      businessId,
      from: "2020-01-01",
      to: "2020-01-31",
    }),
    null,
  );
  assert.equal(
    await exportCashBookPdfByOwner({
      userId: outsiderId,
      businessId,
      filters: {
        from: "2020-01-01",
        to: "2020-01-31",
        account: "all",
        money: "all",
      },
    }),
    null,
  );
  assert.equal(
    await exportDebtorsSummaryPdfByOwner({
      userId: outsiderId,
      businessId,
      filters: {
        from: "2020-01-01",
        to: "2020-01-31",
        customer: "all",
        status: "all",
      },
    }),
    null,
  );
  assert.equal(
    await exportCreditorsSummaryPdfByOwner({
      userId: outsiderId,
      businessId,
      filters: {
        from: "2020-01-01",
        to: "2020-01-31",
        supplier: "all",
        status: "all",
      },
    }),
    null,
  );
});

test("empty reports generate readable PDFs with empty states", async () => {
  const { businessId, userId } = await setupBusiness("pdf-empty");
  const generatedAt = new Date("2026-12-16T16:30:00.000Z");

  const trial = await exportTrialBalancePdfByOwner({
    userId,
    businessId,
    asOf: "2020-01-31",
    generatedAt,
  });
  assert.ok(trial);
  const trialText = await readPdfText(trial.buffer);
  assert.match(trialText, /No transactions have been recorded yet/);
  assert.match(trialText, /Balanced/);
  assert.match(trialText, /₦0\.00/);
  assert.match(trialText, /Page 1 of 1/);

  const income = await exportIncomeStatementPdfByOwner({
    userId,
    businessId,
    from: "2020-01-01",
    to: "2020-01-31",
    generatedAt,
  });
  assert.ok(income);
  const incomeText = await readPdfText(income.buffer);
  assert.match(
    incomeText,
    /No revenue, expenses, or purchases were recorded in this period/,
  );
  assert.match(incomeText, /Preliminary financial result/);
  assert.match(incomeText, /₦0\.00/);

  const cashBook = await exportCashBookPdfByOwner({
    userId,
    businessId,
    filters: {
      from: "2020-01-01",
      to: "2020-01-31",
      account: "all",
      money: "all",
    },
    generatedAt,
  });
  assert.ok(cashBook);
  const cashText = await readPdfText(cashBook.buffer);
  assert.match(
    cashText,
    /No cash or bank transactions match the selected filters/,
  );
  assert.match(cashText, /Opening cash/);
  assert.match(cashText, /Closing cash/);

  const debtors = await exportDebtorsSummaryPdfByOwner({
    userId,
    businessId,
    filters: {
      from: "2020-01-01",
      to: "2020-01-31",
      customer: "all",
      status: "all",
    },
    generatedAt,
  });
  assert.ok(debtors);
  const debtorsText = await readPdfText(debtors.buffer);
  assert.match(
    debtorsText,
    /No customer receivables match the selected filters/,
  );
  assert.match(debtorsText, /Total receivables/);
  assert.match(debtorsText, /₦0\.00/);

  const creditors = await exportCreditorsSummaryPdfByOwner({
    userId,
    businessId,
    filters: {
      from: "2020-01-01",
      to: "2020-01-31",
      supplier: "all",
      status: "all",
    },
    generatedAt,
  });
  assert.ok(creditors);
  const creditorsText = await readPdfText(creditors.buffer);
  assert.match(
    creditorsText,
    /No supplier payables match the selected filters/,
  );
  assert.match(creditorsText, /Total payables/);
  assert.match(creditorsText, /₦0\.00/);
});
