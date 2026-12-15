import { eq } from "drizzle-orm";

import { db } from "@/db";
import { accounts } from "@/db/schema";
import { defaultChartOfAccounts } from "@/libs/chartOfAccounts";
import { DBError } from "@/libs/errors";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function insertDefaultAccounts(tx: Transaction, businessId: string) {
  try {
    await tx
      .insert(accounts)
      .values(
        defaultChartOfAccounts.map((account) => ({
          ...account,
          businessId,
        })),
      )
      .onConflictDoNothing({
        target: [accounts.businessId, accounts.code],
      });

    return await tx
      .select()
      .from(accounts)
      .where(eq(accounts.businessId, businessId));
  } catch (error) {
    throw new DBError("Failed to initialize business accounts", {
      operation: "initializeBusinessAccounts",
      cause: error,
    });
  }
}

export async function initializeBusinessAccounts(
  businessId: string,
  tx?: Transaction,
) {
  if (tx) {
    return insertDefaultAccounts(tx, businessId);
  }

  return db.transaction((transaction) =>
    insertDefaultAccounts(transaction, businessId),
  );
}
