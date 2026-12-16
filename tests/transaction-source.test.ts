import assert from "node:assert/strict";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { eq } from "drizzle-orm";

import {
  accounts,
  businesses,
  transactions,
  users,
} from "@/db/schema";
import { parseBusinessDate } from "@/libs/business-date";

const USER_ID = "source-test-user";
const BUSINESS_ID = "source-test-business";

let db: (typeof import("@/db"))["db"];
let recordTransaction: (typeof import("@/services/transaction"))["recordTransaction"];
let recordTransactionWithinTransaction: (typeof import("@/services/transaction"))["recordTransactionWithinTransaction"];

before(async () => {
  process.env.BOOKKEEPER_DB_URL = "file::memory:";
  process.env.BOOKKEEPER_DB_AUTHTOKEN = "";

  const dbModule = await import("@/db");
  const transactionService = await import("@/services/transaction");
  const { migrate } = await import("drizzle-orm/libsql/migrator");

  db = dbModule.db;
  recordTransaction = transactionService.recordTransaction;
  recordTransactionWithinTransaction =
    transactionService.recordTransactionWithinTransaction;

  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });

  await db.insert(users).values({
    id: USER_ID,
    name: "Source Test User",
    email: "source-test@example.com",
    passwordHash: "not-used-in-test",
  });
  await db.insert(businesses).values({
    id: BUSINESS_ID,
    ownerId: USER_ID,
    name: "Source Test Business",
  });
  await db.insert(accounts).values([
    {
      businessId: BUSINESS_ID,
      code: "1001",
      name: "Cash",
      type: "asset",
      normalBalance: "debit",
    },
    {
      businessId: BUSINESS_ID,
      code: "4001",
      name: "Sales Revenue",
      type: "income",
      normalBalance: "credit",
    },
  ]);
});

function day(value: string) {
  const date = parseBusinessDate(value);

  if (!date) {
    throw new Error(`Invalid test date: ${value}`);
  }

  return date;
}

test("manual transaction recording path stores source manual", async () => {
  const result = await recordTransaction(
    {
      businessId: BUSINESS_ID,
      description: "Manual cash sale",
      amount: 150_000,
      scenario: "cash_sale",
      paymentMethod: "cash",
      transactionDate: day("2026-12-09"),
      source: "manual",
    },
    USER_ID,
  );

  assert.equal(result.transaction.source, "manual");
  assert.equal(result.transaction.type, "sale");
  assert.equal(
    result.transaction.transactionDate.toISOString(),
    "2026-12-09T00:00:00.000Z",
  );

  const [stored] = await db
    .select({
      source: transactions.source,
      type: transactions.type,
    })
    .from(transactions)
    .where(eq(transactions.id, result.transaction.id));

  assert.deepEqual(stored, { source: "manual", type: "sale" });
  assert.equal(result.journalEntry.transactionId, result.transaction.id);
  assert.equal(
    result.journalEntryLines.reduce((total, line) => total + line.debit, 0),
    150_000,
  );
  assert.equal(
    result.journalEntryLines.reduce((total, line) => total + line.credit, 0),
    150_000,
  );
});

test("AI confirmation transaction recording path stores source ai", async () => {
  const result = await db.transaction((tx) =>
    recordTransactionWithinTransaction(
      {
        businessId: BUSINESS_ID,
        description: "AI confirmed cash sale",
        amount: 250_000,
        scenario: "cash_sale",
        paymentMethod: "cash",
        transactionDate: day("2026-12-10"),
        source: "ai",
      },
      tx,
      USER_ID,
    ),
  );

  assert.equal(result.transaction.source, "ai");
  assert.equal(result.transaction.type, "sale");
  assert.equal(
    result.transaction.transactionDate.toISOString(),
    "2026-12-10T00:00:00.000Z",
  );

  const [stored] = await db
    .select({
      source: transactions.source,
      type: transactions.type,
    })
    .from(transactions)
    .where(eq(transactions.id, result.transaction.id));

  assert.deepEqual(stored, { source: "ai", type: "sale" });
  assert.equal(result.journalEntry.transactionId, result.transaction.id);
  assert.equal(
    result.journalEntryLines.reduce((total, line) => total + line.debit, 0),
    250_000,
  );
  assert.equal(
    result.journalEntryLines.reduce((total, line) => total + line.credit, 0),
    250_000,
  );
});
