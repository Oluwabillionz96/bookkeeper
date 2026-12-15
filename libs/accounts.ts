import { eq } from "drizzle-orm";

import { db } from "@/db";
import { accounts } from "@/db/schema";
import { defaultChartOfAccounts } from "@/libs/chartOfAccounts";

export async function initializeBusinessAccounts(businessId: string) {
  return db.transaction(async (tx) => {
    await tx
      .insert(accounts)
      .values(
        defaultChartOfAccounts.map((account) => ({
          ...account,
          businessId,
          isSystem: true,
        })),
      )
      .onConflictDoNothing({
        target: [accounts.businessId, accounts.code],
      });

    return tx
      .select()
      .from(accounts)
      .where(eq(accounts.businessId, businessId));
  });
}
