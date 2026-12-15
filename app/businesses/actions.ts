"use server";

import { cacheLife, cacheTag, updateTag } from "next/cache";
import { and, desc, eq, sql } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import {
  accounts,
  businesses,
  journalEntries,
  journalEntryLines,
  transactions,
  type Transaction,
} from "@/db/schema";
import { initializeBusinessAccounts } from "@/libs/accounts";
import { logError } from "@/libs/errors";
import { getSession, readSession } from "@/libs/session";
import { createBusinessSchema } from "@/libs/zodSchema";
import { ACCOUNT_CODES } from "@/services/transaction";

const RECENT_TRANSACTIONS_LIMIT = 5;

type CreateBusinessResult =
  | { status: "success" }
  | { status: "unauthenticated" }
  | { status: "invalid"; fieldErrors: { name?: string[] } }
  | { status: "error"; message: string };

export async function getBusinesses() {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  return getBusinessesByUserId(session.userId);
}

export type BusinessDashboard = {
  business: {
    id: string;
    name: string;
  };
  cashBalance: number;
  bankBalance: number;
  totalSales: number;
  totalExpenses: number;
  recentTransactions: Pick<
    Transaction,
    "id" | "description" | "amount" | "type" | "transactionDate"
  >[];
  hasMoreTransactions: boolean;
};

export async function getBusinessDashboard(
  businessId: string,
): Promise<BusinessDashboard> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const dashboard = await getBusinessDashboardByOwner(
    session.userId,
    businessId,
  );

  if (!dashboard) {
    notFound();
  }

  return dashboard;
}

export async function createBusiness(input: {
  name: string;
}): Promise<CreateBusinessResult> {
  const session = await getSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  const parsed = createBusinessSchema.safeParse(input);

  if (!parsed.success) {
    return {
      status: "invalid",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    await db.transaction(async (tx) => {
      const [business] = await tx
        .insert(businesses)
        .values({ ownerId: session.userId, name: parsed.data.name })
        .returning({ id: businesses.id });

      await initializeBusinessAccounts(business.id, tx);
    });

    updateTag(`businesses:${session.userId}`);

    return { status: "success" };
  } catch (error) {
    logError("Business creation failed", error);
    return { status: "error", message: "Something went wrong" };
  }
}

async function getBusinessesByUserId(userId: string) {
  "use cache";
  cacheTag(`businesses:${userId}`);
  cacheLife("minutes");

  return db
    .select()
    .from(businesses)
    .where(eq(businesses.ownerId, userId))
    .orderBy(desc(businesses.createdAt));
}

async function getBusinessDashboardByOwner(
  userId: string,
  businessId: string,
): Promise<BusinessDashboard | null> {
  "use cache";
  cacheTag(`business-dashboard:${businessId}`);
  cacheLife("minutes");

  const [business] = await db
    .select({ id: businesses.id, name: businesses.name })
    .from(businesses)
    .where(
      and(eq(businesses.id, businessId), eq(businesses.ownerId, userId)),
    )
    .limit(1);

  if (!business) {
    return null;
  }

  const [accountTotals, recentTransactions, transactionCounts] =
    await Promise.all([
      db
        .select({
          code: accounts.code,
          type: accounts.type,
          debit:
            sql<number>`coalesce(sum(${journalEntryLines.debit}), 0)`.mapWith(
              Number,
            ),
          credit:
            sql<number>`coalesce(sum(${journalEntryLines.credit}), 0)`.mapWith(
              Number,
            ),
        })
        .from(journalEntries)
        .innerJoin(
          journalEntryLines,
          eq(journalEntryLines.journalEntryId, journalEntries.id),
        )
        .innerJoin(accounts, eq(accounts.id, journalEntryLines.accountId))
        .where(
          and(
            eq(journalEntries.businessId, businessId),
            eq(accounts.businessId, businessId),
          ),
        )
        .groupBy(accounts.id, accounts.code, accounts.type),
      db
        .select({
          id: transactions.id,
          description: transactions.description,
          amount: transactions.amount,
          type: transactions.type,
          transactionDate: transactions.transactionDate,
        })
        .from(transactions)
        .where(eq(transactions.businessId, businessId))
        .orderBy(
          desc(transactions.transactionDate),
          desc(transactions.createdAt),
        )
        .limit(RECENT_TRANSACTIONS_LIMIT),
      db
        .select({
          count: sql<number>`count(*)`.mapWith(Number),
        })
        .from(transactions)
        .where(eq(transactions.businessId, businessId)),
    ]);

  const transactionCount = transactionCounts[0]?.count ?? 0;

  let cashBalance = 0;
  let bankBalance = 0;
  let totalSales = 0;
  let totalExpenses = 0;

  for (const account of accountTotals) {
    if (account.code === ACCOUNT_CODES.cash) {
      cashBalance = account.debit - account.credit;
    }

    if (account.code === ACCOUNT_CODES.bank) {
      bankBalance = account.debit - account.credit;
    }

    if (account.type === "income") {
      totalSales += account.credit - account.debit;
    }

    if (account.type === "expense") {
      totalExpenses += account.debit - account.credit;
    }
  }

  return {
    business,
    cashBalance,
    bankBalance,
    totalSales,
    totalExpenses,
    recentTransactions,
    hasMoreTransactions: transactionCount > RECENT_TRANSACTIONS_LIMIT,
  };
}
