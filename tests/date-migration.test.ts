import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { createClient } from "@libsql/client";

const MIGRATION_URL = new URL(
  "../drizzle/0015_normalize_transaction_dates.sql",
  import.meta.url,
);

async function runMigration(client: ReturnType<typeof createClient>) {
  const sql = await readFile(MIGRATION_URL, "utf8");
  const statements = sql
    .split("--> statement-breakpoint")
    .map((statement) => statement.trim())
    .filter(Boolean);
  let rowsAffected = 0;

  for (const statement of statements) {
    const result = await client.execute(statement);
    rowsAffected += result.rowsAffected;
  }

  return rowsAffected;
}

test("legacy transaction dates migrate by Africa/Lagos calendar date and are idempotent", async () => {
  const client = createClient({ url: "file::memory:" });

  try {
    await client.execute(`
      CREATE TABLE transactions (
        id TEXT PRIMARY KEY NOT NULL,
        description TEXT NOT NULL,
        transaction_date INTEGER NOT NULL
      )
    `);

    const fixtures = [
      {
        id: "lagos-midnight",
        description: "Entered as December 9 in Lagos",
        original: Date.UTC(2026, 11, 8, 23, 0, 0) / 1000,
        expected: Date.UTC(2026, 11, 9) / 1000,
      },
      {
        id: "non-midnight-same-day",
        description: "Legacy non-midnight timestamp",
        original: Date.UTC(2026, 11, 8, 20, 5, 4) / 1000,
        expected: Date.UTC(2026, 11, 8) / 1000,
      },
      {
        id: "already-normalized",
        description: "Already UTC midnight",
        original: Date.UTC(2026, 11, 10) / 1000,
        expected: Date.UTC(2026, 11, 10) / 1000,
      },
      {
        id: "last-second",
        description: "One second before Lagos midnight",
        original: Date.UTC(2026, 11, 8, 23, 59, 59) / 1000,
        expected: Date.UTC(2026, 11, 9) / 1000,
      },
      {
        id: "year-boundary",
        description: "Crosses the year boundary in Lagos",
        original: Date.UTC(2026, 11, 31, 23, 0, 0) / 1000,
        expected: Date.UTC(2027, 0, 1) / 1000,
      },
    ];

    for (const fixture of fixtures) {
      await client.execute({
        sql: "INSERT INTO transactions (id, description, transaction_date) VALUES (?, ?, ?)",
        args: [fixture.id, fixture.description, fixture.original],
      });
    }

    const changedFirstRun = await runMigration(client);

    assert.equal(changedFirstRun, 4);

    const afterFirstRun = await client.execute(
      "SELECT id, description, transaction_date FROM transactions ORDER BY id",
    );
    const rowsAfterFirstRun = new Map(
      afterFirstRun.rows.map((row) => [String(row.id), row]),
    );

    for (const fixture of fixtures) {
      const row = rowsAfterFirstRun.get(fixture.id);

      assert.ok(row);
      assert.equal(Number(row.transaction_date), fixture.expected);
      assert.equal(String(row.description), fixture.description);
    }

    const changedSecondRun = await runMigration(client);

    assert.equal(changedSecondRun, 0);

    const afterSecondRun = await client.execute(
      "SELECT id, transaction_date FROM transactions ORDER BY id",
    );

    for (const row of afterSecondRun.rows) {
      assert.equal(Number(row.transaction_date) % 86_400, 0);
    }
  } finally {
    client.close();
  }
});
