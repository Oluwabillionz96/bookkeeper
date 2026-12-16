import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { eq, sql } from "drizzle-orm";

import {
  accounts,
  businesses,
  customers,
  journalEntries,
  journalEntryLines,
  suppliers,
  transactions,
  users,
} from "@/db/schema";
import { parseBusinessDate } from "@/libs/business-date";
import {
  AuthError,
  ConflictError,
  DBError,
  ForbiddenError,
  ValidationError,
} from "@/libs/errors";

let db: (typeof import("@/db"))["db"];
let initializeBusinessAccounts: (typeof import("@/libs/accounts"))["initializeBusinessAccounts"];
let recordOpeningBalances: (typeof import("@/services/opening-balance"))["recordOpeningBalances"];
let recordTransaction: (typeof import("@/services/transaction"))["recordTransaction"];
let createBusinessWithOpeningBalances: (typeof import("@/services/businesses"))["createBusinessWithOpeningBalances"];
let getCashBookByOwner: (typeof import("@/services/cash-book"))["getCashBookByOwner"];
let getDebtorsByOwner: (typeof import("@/services/debtors"))["getDebtorsByOwner"];
let getCreditorsByOwner: (typeof import("@/services/creditors"))["getCreditorsByOwner"];

before(async () => {
  process.env.BOOKKEEPER_DB_URL = "file::memory:";
  process.env.BOOKKEEPER_DB_AUTHTOKEN = "";

  const dbModule = await import("@/db");
  const accountsLib = await import("@/libs/accounts");
  const openingBalanceService = await import("@/services/opening-balance");
  const transactionService = await import("@/services/transaction");
  const businessService = await import("@/services/businesses");
  const cashBookService = await import("@/services/cash-book");
  const debtorsService = await import("@/services/debtors");
  const creditorsService = await import("@/services/creditors");
  const { migrate } = await import("drizzle-orm/libsql/migrator");

  db = dbModule.db;
  initializeBusinessAccounts = accountsLib.initializeBusinessAccounts;
  recordOpeningBalances = openingBalanceService.recordOpeningBalances;
  recordTransaction = transactionService.recordTransaction;
  createBusinessWithOpeningBalances =
    businessService.createBusinessWithOpeningBalances;
  getCashBookByOwner = cashBookService.getCashBookByOwner;
  getDebtorsByOwner = debtorsService.getDebtorsByOwner;
  getCreditorsByOwner = creditorsService.getCreditorsByOwner;

  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
});

function day(value: string) {
  const date = parseBusinessDate(value);

  if (!date) {
    throw new Error(`Invalid test date: ${value}`);
  }

  return date;
}

let sequence = 0;

async function setupBusiness(prefix = "opening") {
  sequence += 1;
  const userId = `${prefix}-user-${sequence}`;
  const businessId = `${prefix}-business-${sequence}`;

  await db.insert(users).values({
    id: userId,
    name: "Opening Balance Test User",
    email: `${userId}@example.com`,
    passwordHash: "not-used-in-test",
  });
  await db.insert(businesses).values({
    id: businessId,
    ownerId: userId,
    name: "Opening Balance Test Business",
  });
  await initializeBusinessAccounts(businessId);

  return { userId, businessId };
}

type PostingLine = {
  code: string;
  debit: number;
  credit: number;
};

type Posting = {
  type: string;
  source: string;
  amount: number;
  transactionDate: Date;
  customerId: string | null;
  supplierId: string | null;
  lines: PostingLine[];
};

async function getPostings(businessId: string) {
  const rows = await db
    .select({
      description: transactions.description,
      type: transactions.type,
      source: transactions.source,
      amount: transactions.amount,
      transactionDate: transactions.transactionDate,
      customerId: transactions.customerId,
      supplierId: transactions.supplierId,
      accountCode: accounts.code,
      debit: journalEntryLines.debit,
      credit: journalEntryLines.credit,
    })
    .from(transactions)
    .innerJoin(
      journalEntries,
      eq(journalEntries.transactionId, transactions.id),
    )
    .innerJoin(
      journalEntryLines,
      eq(journalEntryLines.journalEntryId, journalEntries.id),
    )
    .innerJoin(accounts, eq(accounts.id, journalEntryLines.accountId))
    .where(eq(transactions.businessId, businessId));

  const postings = new Map<string, Posting>();

  for (const row of rows) {
    let posting = postings.get(row.description);

    if (!posting) {
      posting = {
        type: row.type,
        source: row.source,
        amount: row.amount,
        transactionDate: row.transactionDate,
        customerId: row.customerId,
        supplierId: row.supplierId,
        lines: [],
      };
      postings.set(row.description, posting);
    }

    posting.lines.push({
      code: row.accountCode,
      debit: row.debit,
      credit: row.credit,
    });
  }

  for (const posting of postings.values()) {
    posting.lines.sort((left, right) => left.code.localeCompare(right.code));
  }

  return postings;
}

function requirePosting(postings: Map<string, Posting>, description: string) {
  const posting = postings.get(description);

  assert.ok(posting, `Missing posting: ${description}`);
  return posting;
}

test("records balanced opening entries with automatic owner capital and attribution", async () => {
  const { businessId, userId } = await setupBusiness();

  const result = await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "1000",
      bank: "2,500.50",
      customers: [
        { name: "Alice", amount: "1,500.25" },
        { name: "Zero Customer", amount: "0.00" },
      ],
      suppliers: [
        { name: "Acme", amount: 750.5 },
        { name: "Zero Supplier", amount: 0 },
      ],
    },
    userId,
  );

  assert.equal(result.transactions.length, 4);
  assert.equal(result.journalEntries.length, 4);
  assert.equal(result.journalEntryLines.length, 8);
  assert.deepEqual(
    result.customers.map((customer) => customer.name),
    ["Alice"],
  );
  assert.deepEqual(
    result.suppliers.map((supplier) => supplier.name),
    ["Acme"],
  );
  assert.deepEqual(result.totals, {
    cash: 100_000,
    bank: 250_050,
    customerReceivables: 150_025,
    supplierPayables: 75_050,
    ownersCapital: 425_025,
  });

  for (const transaction of result.transactions) {
    assert.equal(transaction.type, "opening_balance");
    assert.equal(transaction.source, "manual");
    assert.equal(
      transaction.transactionDate.toISOString(),
      "2020-01-01T00:00:00.000Z",
    );
  }

  const postings = await getPostings(businessId);
  assert.equal(postings.size, 4);

  for (const posting of postings.values()) {
    assert.equal(posting.lines.length, 2);
    assert.equal(
      posting.lines.reduce((total, line) => total + line.debit, 0),
      posting.amount,
    );
    assert.equal(
      posting.lines.reduce((total, line) => total + line.credit, 0),
      posting.amount,
    );
  }

  const cash = requirePosting(postings, "Opening cash balance");
  assert.equal(cash.type, "opening_balance");
  assert.equal(cash.source, "manual");
  assert.deepEqual(cash.lines, [
    { code: "1001", debit: 100_000, credit: 0 },
    { code: "3001", debit: 0, credit: 100_000 },
  ]);

  const bank = requirePosting(postings, "Opening bank balance");
  assert.deepEqual(bank.lines, [
    { code: "1002", debit: 250_050, credit: 0 },
    { code: "3001", debit: 0, credit: 250_050 },
  ]);

  const receivable = requirePosting(postings, "Opening receivable - Alice");
  assert.equal(receivable.customerId, result.customers[0].id);
  assert.equal(receivable.supplierId, null);
  assert.deepEqual(receivable.lines, [
    { code: "1101", debit: 150_025, credit: 0 },
    { code: "3001", debit: 0, credit: 150_025 },
  ]);

  const payable = requirePosting(postings, "Opening payable - Acme");
  assert.equal(payable.supplierId, result.suppliers[0].id);
  assert.equal(payable.customerId, null);
  assert.deepEqual(payable.lines, [
    { code: "2001", debit: 0, credit: 75_050 },
    { code: "3001", debit: 75_050, credit: 0 },
  ]);

  const customerRows = await db
    .select({ name: customers.name })
    .from(customers)
    .where(eq(customers.businessId, businessId));
  const supplierRows = await db
    .select({ name: suppliers.name })
    .from(suppliers)
    .where(eq(suppliers.businessId, businessId));

  assert.deepEqual(
    customerRows.map((row) => row.name),
    ["Alice"],
  );
  assert.deepEqual(
    supplierRows.map((row) => row.name),
    ["Acme"],
  );
});

test("calculates owner capital automatically including a net debit balance", async () => {
  const { businessId, userId } = await setupBusiness();

  const result = await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "100.00",
      suppliers: [{ name: "Big Supplier", amount: "250.00" }],
    },
    userId,
  );

  assert.equal(result.transactions.length, 2);
  assert.deepEqual(result.totals, {
    cash: 10_000,
    bank: 0,
    customerReceivables: 0,
    supplierPayables: 25_000,
    ownersCapital: -15_000,
  });

  const postings = await getPostings(businessId);
  const cash = requirePosting(postings, "Opening cash balance");
  const payable = requirePosting(
    postings,
    "Opening payable - Big Supplier",
  );

  assert.deepEqual(cash.lines, [
    { code: "1001", debit: 10_000, credit: 0 },
    { code: "3001", debit: 0, credit: 10_000 },
  ]);
  assert.deepEqual(payable.lines, [
    { code: "2001", debit: 0, credit: 25_000 },
    { code: "3001", debit: 25_000, credit: 0 },
  ]);
});

test("opening receivables and payables work with repayments and payments", async () => {
  const { businessId, userId } = await setupBusiness();

  const opening = await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      customers: [{ name: "Alice", amount: "500" }],
      suppliers: [{ name: "Acme", amount: "300" }],
    },
    userId,
  );
  const customerId = opening.customers[0].id;
  const supplierId = opening.suppliers[0].id;

  await recordTransaction(
    {
      businessId,
      description: "Alice repayment",
      amount: 20_000,
      scenario: "customer_debt_repayment",
      paymentMethod: "cash",
      customerId,
      transactionDate: day("2020-02-01"),
      source: "manual",
    },
    userId,
  );

  await assert.rejects(
    recordTransaction(
      {
        businessId,
        description: "Alice overpayment",
        amount: 40_000,
        scenario: "customer_debt_repayment",
        paymentMethod: "cash",
        customerId,
        transactionDate: day("2020-02-01"),
        source: "manual",
      },
      userId,
    ),
    ValidationError,
  );

  await recordTransaction(
    {
      businessId,
      description: "Acme payment",
      amount: 10_000,
      scenario: "supplier_debt_payment",
      paymentMethod: "bank",
      supplierId,
      transactionDate: day("2020-02-01"),
      source: "manual",
    },
    userId,
  );

  await assert.rejects(
    recordTransaction(
      {
        businessId,
        description: "Acme overpayment",
        amount: 25_000,
        scenario: "supplier_debt_payment",
        paymentMethod: "bank",
        supplierId,
        transactionDate: day("2020-02-01"),
        source: "manual",
      },
      userId,
    ),
    ValidationError,
  );
});

test("records nothing for all-zero opening balances", async () => {
  const { businessId, userId } = await setupBusiness();

  const result = await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "",
      bank: "0.00",
      customers: [{ name: "Zero Customer", amount: "0" }],
      suppliers: [{ name: "Zero Supplier", amount: 0 }],
    },
    userId,
  );

  assert.deepEqual(result.transactions, []);
  assert.deepEqual(result.journalEntries, []);
  assert.deepEqual(result.journalEntryLines, []);
  assert.deepEqual(result.customers, []);
  assert.deepEqual(result.suppliers, []);
  assert.deepEqual(result.totals, {
    cash: 0,
    bank: 0,
    customerReceivables: 0,
    supplierPayables: 0,
    ownersCapital: 0,
  });

  const transactionRows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.businessId, businessId));
  const customerRows = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.businessId, businessId));
  const supplierRows = await db
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(eq(suppliers.businessId, businessId));

  assert.equal(transactionRows.length, 0);
  assert.equal(customerRows.length, 0);
  assert.equal(supplierRows.length, 0);
});

test("rejects invalid monetary values and excessive totals", async () => {
  const { businessId, userId } = await setupBusiness();

  const invalidInputs: Record<string, unknown>[] = [
    { cash: "-1" },
    { cash: -1 },
    { bank: "10.999" },
    { bank: Number.NaN },
    { customers: [{ name: "Alice", amount: "abc" }] },
    { suppliers: [{ name: "Acme", amount: "100.999" }] },
    { customers: [{ name: "Alice", amount: "" }] },
    { cash: "90071992547410.00" },
    {
      cash: "90071992547409.00",
      customers: [{ name: "Alice", amount: "1.00" }],
    },
  ];

  for (const invalidInput of invalidInputs) {
    await assert.rejects(
      recordOpeningBalances(
        {
          businessId,
          openingDate: "2020-01-01",
          ...invalidInput,
        },
        userId,
      ),
      ValidationError,
    );
  }

  const transactionRows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.businessId, businessId));
  const customerRows = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.businessId, businessId));
  const supplierRows = await db
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(eq(suppliers.businessId, businessId));

  assert.equal(transactionRows.length, 0);
  assert.equal(customerRows.length, 0);
  assert.equal(supplierRows.length, 0);
});

test("rejects invalid dates, duplicate names, and client-supplied capital", async () => {
  const { businessId, userId } = await setupBusiness();

  const invalidInputs: Record<string, unknown>[] = [
    { openingDate: "2999-01-01" },
    { openingDate: "2025-02-30" },
    { openingDate: "01-01-2020" },
    {
      customers: [
        { name: "Alice", amount: "10" },
        { name: " alice ", amount: "5" },
      ],
    },
    {
      suppliers: [
        { name: "Acme", amount: "10" },
        { name: "ACME", amount: "5" },
      ],
    },
    { cash: "10", ownersCapital: "10" },
  ];

  for (const invalidInput of invalidInputs) {
    await assert.rejects(
      recordOpeningBalances(
        {
          businessId,
          openingDate: "2020-01-01",
          ...invalidInput,
        },
        userId,
      ),
      ValidationError,
    );
  }

  await assert.rejects(
    recordOpeningBalances(
      { businessId, openingDate: "2999-01-01" },
      userId,
    ),
    (error: unknown) => {
      assert.ok(error instanceof ValidationError);
      assert.ok(error.fieldErrors.openingDate?.length);
      return true;
    },
  );

  await assert.rejects(
    recordOpeningBalances(
      {
        businessId,
        openingDate: "2020-01-01",
        customers: [
          { name: "Alice", amount: "10" },
          { name: "alice", amount: "5" },
        ],
      },
      userId,
    ),
    (error: unknown) => {
      assert.ok(error instanceof ValidationError);
      assert.ok(error.fieldErrors.customers?.length);
      return true;
    },
  );

  const transactionRows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.businessId, businessId));

  assert.equal(transactionRows.length, 0);
});

test("rejects duplicate opening balance submissions", async () => {
  const { businessId, userId } = await setupBusiness();

  const first = await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "100.00",
    },
    userId,
  );

  assert.equal(first.transactions.length, 1);

  await assert.rejects(
    recordOpeningBalances(
      {
        businessId,
        openingDate: "2020-01-02",
        bank: "200.00",
      },
      userId,
    ),
    ConflictError,
  );

  const transactionRows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.businessId, businessId));

  assert.equal(transactionRows.length, 1);
  assert.equal(transactionRows[0].id, first.transactions[0].id);
});

test("rejects opening balances when the business already has transactions", async () => {
  const { businessId, userId } = await setupBusiness();

  await recordTransaction(
    {
      businessId,
      description: "Existing cash sale",
      amount: 100_000,
      scenario: "cash_sale",
      paymentMethod: "cash",
      transactionDate: day("2020-01-01"),
      source: "manual",
    },
    userId,
  );

  await assert.rejects(
    recordOpeningBalances(
      {
        businessId,
        openingDate: "2020-01-01",
        cash: "50.00",
      },
      userId,
    ),
    ConflictError,
  );

  const transactionRows = await db
    .select({ type: transactions.type })
    .from(transactions)
    .where(eq(transactions.businessId, businessId));

  assert.deepEqual(
    transactionRows.map((row) => row.type),
    ["sale"],
  );
});

test("enforces authentication and business ownership", async () => {
  const { businessId } = await setupBusiness();

  await assert.rejects(
    recordOpeningBalances(
      { businessId, openingDate: "2020-01-01", cash: "10.00" },
      "",
    ),
    AuthError,
  );

  await assert.rejects(
    recordOpeningBalances(
      { businessId, openingDate: "2020-01-01", cash: "10.00" },
      "someone-else",
    ),
    ForbiddenError,
  );

  const transactionRows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.businessId, businessId));

  assert.equal(transactionRows.length, 0);
});

test("rolls back all opening balance writes when a later component fails", async () => {
  const { businessId, userId } = await setupBusiness();

  await db.run(sql.raw("DROP TRIGGER IF EXISTS fail_opening_supplier_insert"));
  await db.run(
    sql.raw(
      `CREATE TRIGGER fail_opening_supplier_insert
       BEFORE INSERT ON suppliers
       WHEN NEW.name = 'Exploding Supplier'
       BEGIN
         SELECT RAISE(ABORT, 'forced supplier failure');
       END`,
    ),
  );

  try {
    await assert.rejects(
      recordOpeningBalances(
        {
          businessId,
          openingDate: "2020-01-01",
          cash: "100.00",
          customers: [{ name: "Alice", amount: "50.00" }],
          suppliers: [{ name: "Exploding Supplier", amount: "25.00" }],
        },
        userId,
      ),
      (error: unknown) => {
        assert.ok(error instanceof DBError);
        return true;
      },
    );
  } finally {
    await db.run(
      sql.raw("DROP TRIGGER IF EXISTS fail_opening_supplier_insert"),
    );
  }

  const transactionRows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.businessId, businessId));
  const customerRows = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(customers.businessId, businessId));
  const supplierRows = await db
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(eq(suppliers.businessId, businessId));
  const entryRows = await db
    .select({ id: journalEntries.id })
    .from(journalEntries)
    .where(eq(journalEntries.businessId, businessId));

  assert.equal(transactionRows.length, 0);
  assert.equal(customerRows.length, 0);
  assert.equal(supplierRows.length, 0);
  assert.equal(entryRows.length, 0);

  const retry = await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "10.00",
    },
    userId,
  );

  assert.equal(retry.transactions.length, 1);
});

async function setupOwner(prefix: string) {
  sequence += 1;
  const userId = `${prefix}-user-${sequence}`;

  await db.insert(users).values({
    id: userId,
    name: "Opening Flow Test User",
    email: `${userId}@example.com`,
    passwordHash: "not-used-in-test",
  });

  return userId;
}

test("creates a business and its opening balances in one transaction", async () => {
  const ownerId = await setupOwner("create-flow");

  const result = await createBusinessWithOpeningBalances({
    ownerId,
    name: "Opening Flow Business",
    openingBalances: {
      openingDate: "2020-01-01",
      cash: "100.00",
      bank: "200.00",
      customers: [{ name: "Alice", amount: "300.00" }],
      suppliers: [{ name: "Acme", amount: "50.00" }],
    },
  });

  assert.ok(result.openingBalances);
  assert.equal(result.openingBalances.transactions.length, 4);
  assert.deepEqual(result.openingBalances.totals, {
    cash: 10_000,
    bank: 20_000,
    customerReceivables: 30_000,
    supplierPayables: 5_000,
    ownersCapital: 55_000,
  });

  const [business] = await db
    .select({ id: businesses.id, name: businesses.name })
    .from(businesses)
    .where(eq(businesses.id, result.businessId));
  const accountRows = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.businessId, result.businessId));
  const transactionRows = await db
    .select({ type: transactions.type })
    .from(transactions)
    .where(eq(transactions.businessId, result.businessId));

  assert.equal(business?.id, result.businessId);
  assert.equal(business?.name, "Opening Flow Business");
  assert.ok(accountRows.length > 0);
  assert.deepEqual(
    transactionRows.map((row) => row.type),
    Array(4).fill("opening_balance"),
  );
});

test("creates a zero-balance business when opening balances are skipped", async () => {
  const ownerId = await setupOwner("skip-flow");

  const result = await createBusinessWithOpeningBalances({
    ownerId,
    name: "Skipped Opening Business",
    openingBalances: null,
  });

  assert.equal(result.openingBalances, null);

  const accountRows = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.businessId, result.businessId));
  const transactionRows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.businessId, result.businessId));

  assert.ok(accountRows.length > 0);
  assert.equal(transactionRows.length, 0);
});

test("does not create a business when opening balances are invalid", async () => {
  const ownerId = await setupOwner("invalid-create");

  await assert.rejects(
    createBusinessWithOpeningBalances({
      ownerId,
      name: "Invalid Opening Business",
      openingBalances: {
        openingDate: "2999-01-01",
        cash: "10.00",
      },
    }),
    ValidationError,
  );

  await assert.rejects(
    createBusinessWithOpeningBalances({
      ownerId,
      name: "Invalid Opening Business",
      openingBalances: "not-an-object",
    }),
    ValidationError,
  );

  const businessRows = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.ownerId, ownerId));

  assert.equal(businessRows.length, 0);
});

test("rolls back business creation when opening balance posting fails", async () => {
  const ownerId = await setupOwner("rollback-create");
  const accountRowsBefore = await db
    .select({ id: accounts.id })
    .from(accounts);

  await db.run(sql.raw("DROP TRIGGER IF EXISTS fail_create_supplier_insert"));
  await db.run(
    sql.raw(
      `CREATE TRIGGER fail_create_supplier_insert
       BEFORE INSERT ON suppliers
       WHEN NEW.name = 'Exploding Supplier'
       BEGIN
         SELECT RAISE(ABORT, 'forced supplier failure');
       END`,
    ),
  );

  try {
    await assert.rejects(
      createBusinessWithOpeningBalances({
        ownerId,
        name: "Rollback Business",
        openingBalances: {
          openingDate: "2020-01-01",
          cash: "100.00",
          suppliers: [{ name: "Exploding Supplier", amount: "25.00" }],
        },
      }),
      (error: unknown) => {
        assert.ok(error instanceof DBError);
        return true;
      },
    );
  } finally {
    await db.run(
      sql.raw("DROP TRIGGER IF EXISTS fail_create_supplier_insert"),
    );
  }

  const businessRows = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.ownerId, ownerId));
  const accountRowsAfter = await db
    .select({ id: accounts.id })
    .from(accounts);

  assert.equal(businessRows.length, 0);
  assert.equal(accountRowsAfter.length, accountRowsBefore.length);
});

test("book services classify opening balances as starting balances", async () => {
  const { businessId, userId } = await setupBusiness("books");

  await recordOpeningBalances(
    {
      businessId,
      openingDate: "2020-01-01",
      cash: "100.00",
      bank: "200.00",
      customers: [{ name: "Alice", amount: "300.00" }],
      suppliers: [{ name: "Acme", amount: "50.00" }],
    },
    userId,
  );

  const cashBook = await getCashBookByOwner({ userId, businessId });
  assert.ok(cashBook);
  assert.deepEqual(cashBook.openingBalance, { cash: 10_000, bank: 20_000 });
  assert.deepEqual(cashBook.closingBalance, { cash: 10_000, bank: 20_000 });
  assert.equal(cashBook.entries.length, 0);

  const debtors = await getDebtorsByOwner({ userId, businessId });
  assert.ok(debtors);
  const alice = debtors.accounts.find((account) => account.name === "Alice");
  assert.ok(alice);
  assert.equal(alice.closingBalance, 30_000);
  assert.equal(alice.totalCreditSales, 0);
  assert.equal(alice.entries[0]?.kind, "opening_balance");
  assert.equal(debtors.reconciliation.isReconciled, true);

  const creditors = await getCreditorsByOwner({ userId, businessId });
  assert.ok(creditors);
  const acme = creditors.accounts.find((account) => account.name === "Acme");
  assert.ok(acme);
  assert.equal(acme.closingBalance, 5_000);
  assert.equal(acme.totalCreditPurchases, 0);
  assert.equal(acme.entries[0]?.kind, "opening_balance");
  assert.equal(creditors.reconciliation.isReconciled, true);
});
