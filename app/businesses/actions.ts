"use server";

import { cacheLife, cacheTag, updateTag } from "next/cache";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import {
  accounts,
  businesses,
  customers,
  journalEntries,
  journalEntryLines,
  suppliers,
  transactions,
  type Account,
  type Customer,
  type Supplier,
  type Transaction,
} from "@/db/schema";
import { type CashBook } from "@/libs/cash-book";
import { type CreditorsBook } from "@/libs/creditors";
import { type DebtorsBook } from "@/libs/debtors";
import { type GeneralJournal } from "@/libs/general-journal";
import { type GeneralLedger } from "@/libs/general-ledger";
import {
  type IncomeStatement,
  type IncomeStatementFilters,
} from "@/libs/income-statement";
import { type PurchasesBook } from "@/libs/purchases-book";
import { type PurchasesReturnsBook } from "@/libs/purchases-returns-book";
import { type SalesReturnsBook } from "@/libs/sales-returns-book";
import { type SalesBook } from "@/libs/sales-book";
import {
  type TrialBalance,
  type TrialBalanceFilters,
} from "@/libs/trial-balance";
import { ConflictError, logError, ValidationError } from "@/libs/errors";
import { getSession, readSession } from "@/libs/session";
import { createBusinessSchema } from "@/libs/zodSchema";
import { createBusinessWithOpeningBalances } from "@/services/businesses";
import { getCashBookByOwner } from "@/services/cash-book";
import { getCreditorsByOwner } from "@/services/creditors";
import { getCustomersByOwner } from "@/services/customers";
import { getDebtorsByOwner } from "@/services/debtors";
import { getGeneralJournalByOwner } from "@/services/general-journal";
import { getGeneralLedgerByOwner } from "@/services/general-ledger";
import { getIncomeStatementByOwner } from "@/services/income-statement";
import { recordOpeningBalances } from "@/services/opening-balance";
import { getPurchasesBookByOwner } from "@/services/purchases-book";
import { getPurchasesReturnsBookByOwner } from "@/services/purchases-returns-book";
import { getSalesReturnsBookByOwner } from "@/services/sales-returns-book";
import { getSalesBookByOwner } from "@/services/sales-book";
import { getSuppliersByOwner } from "@/services/suppliers";
import { getTrialBalanceByOwner } from "@/services/trial-balance";
import { ACCOUNT_CODES } from "@/services/transaction";

const RECENT_TRANSACTIONS_LIMIT = 5;

export type OpeningBalanceFieldErrors = {
  openingDate?: string[];
  cash?: string[];
  bank?: string[];
  customers?: string[];
  suppliers?: string[];
  [key: string]: string[] | undefined;
};

export type CreateBusinessFieldErrors = OpeningBalanceFieldErrors & {
  name?: string[];
};

type CreateBusinessResult =
  | { status: "success"; businessId: string }
  | { status: "unauthenticated" }
  | { status: "invalid"; fieldErrors: CreateBusinessFieldErrors }
  | { status: "error"; message: string };

export type AddOpeningBalancesResult =
  | { status: "success" }
  | { status: "unauthenticated" }
  | { status: "invalid"; fieldErrors: OpeningBalanceFieldErrors }
  | { status: "conflict"; message: string }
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
  recentTransactions: TransactionHistoryItem[];
  hasMoreTransactions: boolean;
};

export type TransactionHistoryLine = {
  id: string;
  debit: number;
  credit: number;
  accountCode: string;
  accountName: string;
  accountType: Account["type"];
};

export type TransactionHistoryItem = Pick<
  Transaction,
  "id" | "description" | "amount" | "type" | "transactionDate"
> & {
  paymentMethod: "cash" | "bank" | null;
  customerName: string | null;
  supplierName: string | null;
  journalLines: TransactionHistoryLine[];
};

export type BusinessTransactions = {
  business: {
    id: string;
    name: string;
  };
  transactions: TransactionHistoryItem[];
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

export async function getBusinessTransactions(
  businessId: string,
): Promise<BusinessTransactions> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const history = await getBusinessTransactionsByOwner(
    session.userId,
    businessId,
  );

  if (!history) {
    notFound();
  }

  return history;
}

export async function getCustomers(businessId: string): Promise<Customer[]> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const customers = await getCustomersByOwnerCached(session.userId, businessId);

  if (!customers) {
    notFound();
  }

  return customers;
}

export async function getSuppliers(businessId: string): Promise<Supplier[]> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const suppliers = await getSuppliersByOwnerCached(session.userId, businessId);

  if (!suppliers) {
    notFound();
  }

  return suppliers;
}

export async function getDebtors(businessId: string): Promise<DebtorsBook> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const debtors = await getDebtorsByOwnerCached(session.userId, businessId);

  if (!debtors) {
    notFound();
  }

  return debtors;
}

export async function getCreditors(
  businessId: string,
): Promise<CreditorsBook> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const creditors = await getCreditorsByOwnerCached(session.userId, businessId);

  if (!creditors) {
    notFound();
  }

  return creditors;
}

export async function getCashBook(businessId: string): Promise<CashBook> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const cashBook = await getCashBookByOwnerCached(session.userId, businessId);

  if (!cashBook) {
    notFound();
  }

  return cashBook;
}

export async function getSalesBook(businessId: string): Promise<SalesBook> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const salesBook = await getSalesBookByOwnerCached(session.userId, businessId);

  if (!salesBook) {
    notFound();
  }

  return salesBook;
}

export async function getPurchasesBook(
  businessId: string,
): Promise<PurchasesBook> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const purchasesBook = await getPurchasesBookByOwnerCached(
    session.userId,
    businessId,
  );

  if (!purchasesBook) {
    notFound();
  }

  return purchasesBook;
}

export async function getSalesReturnsBook(
  businessId: string,
): Promise<SalesReturnsBook> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const salesReturnsBook = await getSalesReturnsBookByOwnerCached(
    session.userId,
    businessId,
  );

  if (!salesReturnsBook) {
    notFound();
  }

  return salesReturnsBook;
}

export async function getPurchasesReturnsBook(
  businessId: string,
): Promise<PurchasesReturnsBook> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const purchasesReturnsBook = await getPurchasesReturnsBookByOwnerCached(
    session.userId,
    businessId,
  );

  if (!purchasesReturnsBook) {
    notFound();
  }

  return purchasesReturnsBook;
}

export async function getGeneralJournal(
  businessId: string,
): Promise<GeneralJournal> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const generalJournal = await getGeneralJournalByOwnerCached(
    session.userId,
    businessId,
  );

  if (!generalJournal) {
    notFound();
  }

  return generalJournal;
}

export async function getGeneralLedger(
  businessId: string,
): Promise<GeneralLedger> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const generalLedger = await getGeneralLedgerByOwnerCached(
    session.userId,
    businessId,
  );

  if (!generalLedger) {
    notFound();
  }

  return generalLedger;
}

export async function getTrialBalance(
  businessId: string,
  filters: TrialBalanceFilters,
): Promise<TrialBalance> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const trialBalance = await getTrialBalanceByOwnerCached(
    session.userId,
    businessId,
    filters.asOf,
    filters.includeZeroBalances,
  );

  if (!trialBalance) {
    notFound();
  }

  return trialBalance;
}

export async function getIncomeStatement(
  businessId: string,
  filters: IncomeStatementFilters,
): Promise<IncomeStatement> {
  const session = await readSession();

  if (!session) {
    redirect("/api/auth/logout");
  }

  const incomeStatement = await getIncomeStatementByOwnerCached(
    session.userId,
    businessId,
    filters.from,
    filters.to,
  );

  if (!incomeStatement) {
    notFound();
  }

  return incomeStatement;
}

export async function createBusiness(input: {
  name: string;
  openingBalances?: unknown;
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
    const business = await createBusinessWithOpeningBalances({
      ownerId: session.userId,
      name: parsed.data.name,
      openingBalances: input.openingBalances,
    });

    updateTag(`businesses:${session.userId}`);

    return { status: "success", businessId: business.businessId };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: "invalid", fieldErrors: error.fieldErrors };
    }

    logError("Business creation failed", error);
    return { status: "error", message: "Something went wrong" };
  }
}

export async function addOpeningBalances(
  input: unknown,
): Promise<AddOpeningBalancesResult> {
  const session = await getSession();

  if (!session) {
    return { status: "unauthenticated" };
  }

  try {
    const result = await recordOpeningBalances(input, session.userId);
    const businessId = result.businessId;

    updateTag(`business-dashboard:${businessId}`);
    updateTag(`business-transactions:${businessId}`);
    updateTag(`customers:${businessId}`);
    updateTag(`suppliers:${businessId}`);
    updateTag(`debtors:${businessId}`);
    updateTag(`creditors:${businessId}`);
    updateTag(`cash-book:${businessId}`);
    updateTag(`sales-book:${businessId}`);
    updateTag(`purchases-book:${businessId}`);
    updateTag(`sales-returns-book:${businessId}`);
    updateTag(`purchases-returns-book:${businessId}`);
    updateTag(`general-journal:${businessId}`);
    updateTag(`general-ledger:${businessId}`);
    updateTag(`trial-balance:${businessId}`);
    updateTag(`income-statement:${businessId}`);

    return { status: "success" };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: "invalid", fieldErrors: error.fieldErrors };
    }

    if (error instanceof ConflictError) {
      return { status: "conflict", message: error.message };
    }

    logError("Opening balances failed", error);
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

async function getCustomersByOwnerCached(
  userId: string,
  businessId: string,
): Promise<Customer[] | null> {
  "use cache";
  cacheTag(`customers:${businessId}`);
  cacheLife("minutes");

  return getCustomersByOwner({ userId, businessId });
}

async function getSuppliersByOwnerCached(
  userId: string,
  businessId: string,
): Promise<Supplier[] | null> {
  "use cache";
  cacheTag(`suppliers:${businessId}`);
  cacheLife("minutes");

  return getSuppliersByOwner({ userId, businessId });
}

async function getDebtorsByOwnerCached(
  userId: string,
  businessId: string,
): Promise<DebtorsBook | null> {
  "use cache";
  cacheTag(`debtors:${businessId}`);
  cacheLife("minutes");

  return getDebtorsByOwner({ userId, businessId });
}

async function getCreditorsByOwnerCached(
  userId: string,
  businessId: string,
): Promise<CreditorsBook | null> {
  "use cache";
  cacheTag(`creditors:${businessId}`);
  cacheLife("minutes");

  return getCreditorsByOwner({ userId, businessId });
}

async function getCashBookByOwnerCached(
  userId: string,
  businessId: string,
): Promise<CashBook | null> {
  "use cache";
  cacheTag(`cash-book:${businessId}`);
  cacheLife("minutes");

  return getCashBookByOwner({ userId, businessId });
}

async function getSalesBookByOwnerCached(
  userId: string,
  businessId: string,
): Promise<SalesBook | null> {
  "use cache";
  cacheTag(`sales-book:${businessId}`);
  cacheLife("minutes");

  return getSalesBookByOwner({ userId, businessId });
}

async function getPurchasesBookByOwnerCached(
  userId: string,
  businessId: string,
): Promise<PurchasesBook | null> {
  "use cache";
  cacheTag(`purchases-book:${businessId}`);
  cacheLife("minutes");

  return getPurchasesBookByOwner({ userId, businessId });
}

async function getSalesReturnsBookByOwnerCached(
  userId: string,
  businessId: string,
): Promise<SalesReturnsBook | null> {
  "use cache";
  cacheTag(`sales-returns-book:${businessId}`);
  cacheLife("minutes");

  return getSalesReturnsBookByOwner({ userId, businessId });
}

async function getPurchasesReturnsBookByOwnerCached(
  userId: string,
  businessId: string,
): Promise<PurchasesReturnsBook | null> {
  "use cache";
  cacheTag(`purchases-returns-book:${businessId}`);
  cacheLife("minutes");

  return getPurchasesReturnsBookByOwner({ userId, businessId });
}

async function getGeneralJournalByOwnerCached(
  userId: string,
  businessId: string,
): Promise<GeneralJournal | null> {
  "use cache";
  cacheTag(`general-journal:${businessId}`);
  cacheLife("minutes");

  return getGeneralJournalByOwner({ userId, businessId });
}

async function getGeneralLedgerByOwnerCached(
  userId: string,
  businessId: string,
): Promise<GeneralLedger | null> {
  "use cache";
  cacheTag(`general-ledger:${businessId}`);
  cacheLife("minutes");

  return getGeneralLedgerByOwner({ userId, businessId });
}

async function getTrialBalanceByOwnerCached(
  userId: string,
  businessId: string,
  asOf: string,
  includeZeroBalances: boolean,
): Promise<TrialBalance | null> {
  "use cache";
  cacheTag(`trial-balance:${businessId}`);
  cacheLife("minutes");

  return getTrialBalanceByOwner({
    userId,
    businessId,
    asOf,
    includeZeroBalances,
  });
}

async function getIncomeStatementByOwnerCached(
  userId: string,
  businessId: string,
  from: string | null,
  to: string | null,
): Promise<IncomeStatement | null> {
  "use cache";
  cacheTag(`income-statement:${businessId}`);
  cacheLife("minutes");

  return getIncomeStatementByOwner({
    userId,
    businessId,
    from,
    to,
  });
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

  const [accountTotals, recentTransactionRows, transactionCounts] =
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
          customerName: customers.name,
          supplierName: suppliers.name,
        })
        .from(transactions)
        .leftJoin(
          customers,
          and(
            eq(transactions.customerId, customers.id),
            eq(customers.businessId, businessId),
          ),
        )
        .leftJoin(
          suppliers,
          and(
            eq(transactions.supplierId, suppliers.id),
            eq(suppliers.businessId, businessId),
          ),
        )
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

  const linesByTransaction = await getJournalLinesByTransaction(
    businessId,
    recentTransactionRows.map((transaction) => transaction.id),
  );
  const recentTransactions = toTransactionHistoryItems(
    recentTransactionRows,
    linesByTransaction,
  );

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

async function getBusinessTransactionsByOwner(
  userId: string,
  businessId: string,
): Promise<BusinessTransactions | null> {
  "use cache";
  cacheTag(`business-transactions:${businessId}`);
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

  const transactionRows = await db
    .select({
      id: transactions.id,
      description: transactions.description,
      amount: transactions.amount,
      type: transactions.type,
      transactionDate: transactions.transactionDate,
      customerName: customers.name,
      supplierName: suppliers.name,
    })
    .from(transactions)
    .leftJoin(
      customers,
      and(
        eq(transactions.customerId, customers.id),
        eq(customers.businessId, businessId),
      ),
    )
    .leftJoin(
      suppliers,
      and(
        eq(transactions.supplierId, suppliers.id),
        eq(suppliers.businessId, businessId),
      ),
    )
    .where(eq(transactions.businessId, businessId))
    .orderBy(
      desc(transactions.transactionDate),
      desc(transactions.createdAt),
    );

  if (transactionRows.length === 0) {
    return { business, transactions: [] };
  }

  const linesByTransaction = await getJournalLinesByTransaction(businessId);

  return {
    business,
    transactions: toTransactionHistoryItems(
      transactionRows,
      linesByTransaction,
    ),
  };
}

type TransactionSummary = Pick<
  Transaction,
  "id" | "description" | "amount" | "type" | "transactionDate"
> & {
  customerName: string | null;
  supplierName: string | null;
};

async function getJournalLinesByTransaction(
  businessId: string,
  transactionIds?: string[],
) {
  if (transactionIds?.length === 0) {
    return new Map<string, TransactionHistoryLine[]>();
  }

  const lineRows = await db
    .select({
      transactionId: journalEntries.transactionId,
      lineId: journalEntryLines.id,
      debit: journalEntryLines.debit,
      credit: journalEntryLines.credit,
      accountCode: accounts.code,
      accountName: accounts.name,
      accountType: accounts.type,
    })
    .from(journalEntries)
    .innerJoin(
      journalEntryLines,
      eq(journalEntryLines.journalEntryId, journalEntries.id),
    )
    .innerJoin(accounts, eq(accounts.id, journalEntryLines.accountId))
    .where(
      transactionIds
        ? and(
            eq(journalEntries.businessId, businessId),
            inArray(journalEntries.transactionId, transactionIds),
            eq(accounts.businessId, businessId),
          )
        : and(
            eq(journalEntries.businessId, businessId),
            eq(accounts.businessId, businessId),
          ),
    )
    .orderBy(desc(journalEntryLines.debit), journalEntryLines.id);

  const linesByTransaction = new Map<string, TransactionHistoryLine[]>();

  for (const line of lineRows) {
    const lines = linesByTransaction.get(line.transactionId) ?? [];

    lines.push({
      id: line.lineId,
      debit: line.debit,
      credit: line.credit,
      accountCode: line.accountCode,
      accountName: line.accountName,
      accountType: line.accountType,
    });
    linesByTransaction.set(line.transactionId, lines);
  }

  return linesByTransaction;
}

function toTransactionHistoryItems(
  transactionRows: TransactionSummary[],
  linesByTransaction: Map<string, TransactionHistoryLine[]>,
): TransactionHistoryItem[] {
  return transactionRows.map((transaction) => {
    const journalLines = linesByTransaction.get(transaction.id) ?? [];
    let paymentMethod: TransactionHistoryItem["paymentMethod"] = null;

    if (
      journalLines.some((line) => line.accountCode === ACCOUNT_CODES.cash)
    ) {
      paymentMethod = "cash";
    } else if (
      journalLines.some((line) => line.accountCode === ACCOUNT_CODES.bank)
    ) {
      paymentMethod = "bank";
    }

    return {
      ...transaction,
      paymentMethod,
      customerName: transaction.customerName,
      supplierName: transaction.supplierName,
      journalLines,
    };
  });
}
