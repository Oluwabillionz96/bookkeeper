import assert from "node:assert/strict";
import { test } from "node:test";

import { parseBusinessDate } from "@/libs/business-date";
import {
  buildCashBook,
  type CashBookLineRow,
} from "@/libs/cash-book";
import {
  buildCreditorsBook,
  getCreditorEntryKindLabel,
  getCreditorsAccountViews,
  type CreditorLineRow,
} from "@/libs/creditors";
import {
  buildDebtorsBook,
  getDebtorEntryKindLabel,
  getDebtorsAccountViews,
  type DebtorLineRow,
} from "@/libs/debtors";
import { getPaymentMethodLabel } from "@/libs/transaction-display";

const BUSINESS = { id: "business-1", name: "Test Business" };

function day(value: string) {
  const date = parseBusinessDate(value);

  if (!date) {
    throw new Error(`Invalid test date: ${value}`);
  }

  return date;
}

function makeCashRow({
  id,
  transactionType,
  accountCode,
  debit,
  credit,
  date = "2020-01-01",
}: {
  id: string;
  transactionType: CashBookLineRow["transactionType"];
  accountCode: string;
  debit: number;
  credit: number;
  date?: string;
}): CashBookLineRow {
  return {
    lineId: id,
    journalEntryId: `journal-${id}`,
    transactionId: `transaction-${id}`,
    transactionDate: day(date),
    description: id,
    transactionType,
    accountCode,
    normalBalance: "debit",
    debit,
    credit,
    journalCreatedAt: day(date),
  };
}

test("cash book shows opening balances separately from transaction entries", () => {
  const cashBook = buildCashBook({
    business: BUSINESS,
    rows: [
      makeCashRow({
        id: "opening-cash",
        transactionType: "opening_balance",
        accountCode: "1001",
        debit: 100_000,
        credit: 0,
      }),
      makeCashRow({
        id: "opening-bank",
        transactionType: "opening_balance",
        accountCode: "1002",
        debit: 200_000,
        credit: 0,
      }),
      makeCashRow({
        id: "cash-sale",
        transactionType: "sale",
        accountCode: "1001",
        debit: 50_000,
        credit: 0,
        date: "2020-01-02",
      }),
      makeCashRow({
        id: "bank-sale",
        transactionType: "sale",
        accountCode: "1002",
        debit: 30_000,
        credit: 0,
        date: "2020-01-03",
      }),
      makeCashRow({
        id: "cash-expense",
        transactionType: "expense",
        accountCode: "1001",
        debit: 0,
        credit: 20_000,
        date: "2020-01-04",
      }),
    ],
  });

  assert.deepEqual(cashBook.openingBalance, { cash: 100_000, bank: 200_000 });
  assert.deepEqual(cashBook.closingBalance, { cash: 130_000, bank: 230_000 });
  assert.deepEqual(
    cashBook.entries.map((entry) => entry.id),
    ["cash-sale", "bank-sale", "cash-expense"],
  );
  assert.deepEqual(
    cashBook.entries.map((entry) => entry.runningBalance),
    [150_000, 230_000, 130_000],
  );
});

function makeDebtorRow({
  id,
  transactionType,
  debit,
  credit,
  date,
}: {
  id: string;
  transactionType: DebtorLineRow["transactionType"];
  debit: number;
  credit: number;
  date: string;
}): DebtorLineRow {
  return {
    lineId: id,
    journalEntryId: `journal-${id}`,
    transactionId: `transaction-${id}`,
    transactionDate: day(date),
    description: id,
    transactionType,
    debit,
    credit,
    journalCreatedAt: day(date),
    customerId: "customer-1",
    customerName: "Alice",
  };
}

test("debtors book includes opening balances without counting them as credit sales", () => {
  const debtors = buildDebtorsBook({
    business: BUSINESS,
    controlAccountBalance: 105_000,
    rows: [
      makeDebtorRow({
        id: "opening",
        transactionType: "opening_balance",
        debit: 75_000,
        credit: 0,
        date: "2020-01-01",
      }),
      makeDebtorRow({
        id: "credit-sale",
        transactionType: "sale",
        debit: 50_000,
        credit: 0,
        date: "2020-01-02",
      }),
      makeDebtorRow({
        id: "repayment",
        transactionType: "customer_debt_repayment",
        debit: 0,
        credit: 20_000,
        date: "2020-01-03",
      }),
    ],
  });
  const account = debtors.accounts[0];

  assert.equal(account.closingBalance, 105_000);
  assert.equal(account.totalCreditSales, 50_000);
  assert.equal(account.totalRepayments, 20_000);
  assert.deepEqual(
    account.entries.map((entry) => entry.kind),
    ["opening_balance", "credit_sale", "repayment"],
  );
  assert.equal(getDebtorEntryKindLabel("opening_balance"), "Opening balance");
  assert.equal(debtors.reconciliation.isReconciled, true);

  const [allView] = getDebtorsAccountViews(debtors, {
    from: null,
    to: null,
    customer: "all",
    status: "all",
  });

  assert.equal(allView.closingBalance, 105_000);
  assert.equal(allView.periodCreditSales, 50_000);
  assert.equal(allView.periodRepayments, 20_000);

  const [periodView] = getDebtorsAccountViews(debtors, {
    from: "2020-01-02",
    to: "2020-01-03",
    customer: "all",
    status: "all",
  });

  assert.equal(periodView.openingBalance, 75_000);
  assert.equal(periodView.closingBalance, 105_000);
  assert.equal(periodView.periodDebits, 50_000);
  assert.equal(periodView.periodCredits, 20_000);
  assert.equal(periodView.periodCreditSales, 50_000);
  assert.equal(periodView.periodRepayments, 20_000);
  assert.deepEqual(
    periodView.entries.map((entry) => entry.id),
    ["credit-sale", "repayment"],
  );
});

function makeCreditorRow({
  id,
  transactionType,
  debit,
  credit,
  date,
}: {
  id: string;
  transactionType: CreditorLineRow["transactionType"];
  debit: number;
  credit: number;
  date: string;
}): CreditorLineRow {
  return {
    lineId: id,
    journalEntryId: `journal-${id}`,
    transactionId: `transaction-${id}`,
    transactionDate: day(date),
    description: id,
    transactionType,
    debit,
    credit,
    journalCreatedAt: day(date),
    supplierId: "supplier-1",
    supplierName: "Acme",
  };
}

test("creditors book includes opening balances without counting them as credit purchases", () => {
  const creditors = buildCreditorsBook({
    business: BUSINESS,
    controlAccountBalance: 90_000,
    rows: [
      makeCreditorRow({
        id: "opening",
        transactionType: "opening_balance",
        debit: 0,
        credit: 60_000,
        date: "2020-01-01",
      }),
      makeCreditorRow({
        id: "credit-purchase",
        transactionType: "purchase",
        debit: 0,
        credit: 40_000,
        date: "2020-01-02",
      }),
      makeCreditorRow({
        id: "payment",
        transactionType: "supplier_debt_payment",
        debit: 10_000,
        credit: 0,
        date: "2020-01-03",
      }),
    ],
  });
  const account = creditors.accounts[0];

  assert.equal(account.closingBalance, 90_000);
  assert.equal(account.totalCreditPurchases, 40_000);
  assert.equal(account.totalPayments, 10_000);
  assert.deepEqual(
    account.entries.map((entry) => entry.kind),
    ["opening_balance", "credit_purchase", "payment"],
  );
  assert.equal(getCreditorEntryKindLabel("opening_balance"), "Opening balance");
  assert.equal(creditors.reconciliation.isReconciled, true);

  const [allView] = getCreditorsAccountViews(creditors, {
    from: null,
    to: null,
    supplier: "all",
    status: "all",
  });

  assert.equal(allView.closingBalance, 90_000);
  assert.equal(allView.periodCreditPurchases, 40_000);
  assert.equal(allView.periodPayments, 10_000);

  const [periodView] = getCreditorsAccountViews(creditors, {
    from: "2020-01-02",
    to: "2020-01-03",
    supplier: "all",
    status: "all",
  });

  assert.equal(periodView.openingBalance, 60_000);
  assert.equal(periodView.closingBalance, 90_000);
  assert.equal(periodView.periodDebits, 10_000);
  assert.equal(periodView.periodCredits, 40_000);
  assert.equal(periodView.periodCreditPurchases, 40_000);
  assert.equal(periodView.periodPayments, 10_000);
  assert.deepEqual(
    periodView.entries.map((entry) => entry.id),
    ["credit-purchase", "payment"],
  );
});

test("opening balance payment method is neutral instead of on credit", () => {
  assert.equal(getPaymentMethodLabel(null, "opening_balance"), "No payment");
  assert.equal(getPaymentMethodLabel(null), "On credit");
});
