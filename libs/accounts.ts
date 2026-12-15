import { eq } from "drizzle-orm";

import { db } from "@/db";
import { accounts } from "@/db/schema";
import { defaultChartOfAccounts } from "@/libs/chartOfAccounts";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function insertDefaultAccounts(tx: Transaction, businessId: string) {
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

  return tx.select().from(accounts).where(eq(accounts.businessId, businessId));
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
