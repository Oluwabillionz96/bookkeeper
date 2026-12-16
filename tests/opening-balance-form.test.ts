import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getOpeningBalanceSummary,
  hasOpeningBalanceInput,
  validateOpeningBalanceDraft,
  type OpeningBalanceDraft,
} from "@/libs/opening-balance-form";

const PAST_DATE = "2020-01-01";

function makeDraft(
  overrides: Partial<OpeningBalanceDraft> = {},
): OpeningBalanceDraft {
  return {
    openingDate: PAST_DATE,
    cash: "",
    bank: "",
    customers: [],
    suppliers: [],
    ...overrides,
  };
}

test("opening balance form calculates totals and owner capital in kobo", () => {
  const draft = makeDraft({
    cash: "1,000.50",
    bank: "500",
    customers: [
      { id: "customer-1", name: "Alice", amount: "250.25" },
      { id: "customer-2", name: "Bob", amount: "" },
    ],
    suppliers: [{ id: "supplier-1", name: "Acme", amount: "100" }],
  });

  assert.deepEqual(getOpeningBalanceSummary(draft), {
    cash: 100_050,
    bank: 50_000,
    receivables: 25_025,
    payables: 10_000,
    ownersCapital: 165_075,
  });
  assert.equal(hasOpeningBalanceInput(draft), true);
});

test("opening balance form treats blank rows and whitespace as no input", () => {
  const draft = makeDraft({
    openingDate: "",
    cash: " ",
    bank: "",
    customers: [{ id: "customer-1", name: " ", amount: " " }],
    suppliers: [],
  });

  assert.equal(hasOpeningBalanceInput(draft), false);

  const validation = validateOpeningBalanceDraft(draft);

  assert.equal(validation.hasErrors, false);
  assert.equal(validation.hasNonBlankInput, false);
});

test("opening balance form validates dates, amounts, names, and required balance", () => {
  const futureDate = validateOpeningBalanceDraft(
    makeDraft({ openingDate: "2999-01-01", cash: "10" }),
  );
  assert.match(futureDate.errors.openingDate?.[0] ?? "", /future/i);

  const invalidDate = validateOpeningBalanceDraft(
    makeDraft({ openingDate: "2020-02-30", cash: "10" }),
  );
  assert.match(invalidDate.errors.openingDate?.[0] ?? "", /valid opening date/i);

  const negativeCash = validateOpeningBalanceDraft(
    makeDraft({ cash: "-5" }),
  );
  assert.match(negativeCash.errors.cash?.[0] ?? "", /negative/i);

  const tooPreciseBank = validateOpeningBalanceDraft(
    makeDraft({ bank: "10.999" }),
  );
  assert.match(tooPreciseBank.errors.bank?.[0] ?? "", /two decimal/i);

  const customerWithoutAmount = validateOpeningBalanceDraft(
    makeDraft({
      customers: [{ id: "customer-1", name: "Alice", amount: "" }],
    }),
  );
  assert.match(
    customerWithoutAmount.errors.customers?.[0] ?? "",
    /owed by Alice/i,
  );

  const supplierWithoutAmount = validateOpeningBalanceDraft(
    makeDraft({
      suppliers: [{ id: "supplier-1", name: "Acme", amount: "" }],
    }),
  );
  assert.match(
    supplierWithoutAmount.errors.suppliers?.[0] ?? "",
    /owed to Acme/i,
  );

  const duplicateCustomers = validateOpeningBalanceDraft(
    makeDraft({
      customers: [
        { id: "customer-1", name: "Alice", amount: "10" },
        { id: "customer-2", name: " alice ", amount: "5" },
      ],
    }),
  );
  assert.match(
    duplicateCustomers.errors.customers?.[0] ?? "",
    /duplicate customer/i,
  );

  const emptyRequired = validateOpeningBalanceDraft(makeDraft(), {
    requireBalance: true,
  });
  assert.match(emptyRequired.errors.form?.[0] ?? "", /at least one/i);

  const zeroRequired = validateOpeningBalanceDraft(
    makeDraft({ cash: "0" }),
    { requireBalance: true },
  );
  assert.match(zeroRequired.errors.form?.[0] ?? "", /at least one/i);
});

test("opening balance form builds a clean payload and drops blank rows", () => {
  const validation = validateOpeningBalanceDraft(
    makeDraft({
      cash: " 100.00 ",
      bank: "",
      customers: [
        { id: "customer-1", name: " Alice ", amount: " 50.00 " },
        { id: "customer-2", name: "", amount: "" },
      ],
      suppliers: [{ id: "supplier-1", name: " ", amount: " " }],
    }),
    { requireBalance: true },
  );

  assert.equal(validation.hasErrors, false);
  assert.deepEqual(validation.payload, {
    openingDate: PAST_DATE,
    cash: "100.00",
    bank: "",
    customers: [{ name: "Alice", amount: "50.00" }],
    suppliers: [],
  });
});
