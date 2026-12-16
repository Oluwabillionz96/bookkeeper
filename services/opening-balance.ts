import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import {
  accounts,
  businesses,
  journalEntries,
  journalEntryLines,
  transactions,
  type Customer,
  type JournalEntry,
  type JournalEntryLine,
  type Supplier,
  type Transaction,
} from "@/db/schema";
import {
  AppError,
  AuthError,
  ConflictError,
  DBError,
  ForbiddenError,
  isAppError,
  NotFoundError,
  ValidationError,
} from "@/libs/errors";
import {
  openingBalanceInputSchema,
  type OpeningBalanceInput,
} from "@/libs/opening-balance";
import { resolveOrCreateCustomerByNameWithinTransaction } from "@/services/customers";
import { resolveOrCreateSupplierByNameWithinTransaction } from "@/services/suppliers";
import { ACCOUNT_CODES, type TransactionDb } from "@/services/transaction";

export type OpeningBalanceTotals = {
  cash: number;
  bank: number;
  customerReceivables: number;
  supplierPayables: number;
  ownersCapital: number;
};

export type OpeningBalanceResult = {
  businessId: string;
  openingDate: Date;
  transactions: Transaction[];
  journalEntries: JournalEntry[];
  journalEntryLines: JournalEntryLine[];
  customers: Customer[];
  suppliers: Supplier[];
  totals: OpeningBalanceTotals;
};

type OpeningBalanceEntryInput = {
  businessId: string;
  openingDate: Date;
  description: string;
  amount: number;
  debitAccountId: string;
  creditAccountId: string;
  customerId?: string;
  supplierId?: string;
};

function sumAmountsSafely(amounts: number[]): number {
  let total = 0;

  for (const amount of amounts) {
    const nextTotal = total + amount;

    if (!Number.isSafeInteger(nextTotal)) {
      throw new ValidationError("Opening balances total is too large", {
        amount: ["Opening balances total is too large"],
      });
    }

    total = nextTotal;
  }

  return total;
}

async function postOpeningBalanceEntry(
  tx: TransactionDb,
  input: OpeningBalanceEntryInput,
) {
  const [transaction] = await tx
    .insert(transactions)
    .values({
      businessId: input.businessId,
      customerId: input.customerId ?? null,
      supplierId: input.supplierId ?? null,
      description: input.description,
      amount: input.amount,
      type: "opening_balance",
      transactionDate: input.openingDate,
      source: "manual",
    })
    .returning();

  const [journalEntry] = await tx
    .insert(journalEntries)
    .values({
      businessId: input.businessId,
      transactionId: transaction.id,
    })
    .returning();

  const lines = await tx
    .insert(journalEntryLines)
    .values([
      {
        journalEntryId: journalEntry.id,
        accountId: input.debitAccountId,
        debit: input.amount,
        credit: 0,
      },
      {
        journalEntryId: journalEntry.id,
        accountId: input.creditAccountId,
        debit: 0,
        credit: input.amount,
      },
    ])
    .returning();

  const totalDebit = lines.reduce((total, line) => total + line.debit, 0);
  const totalCredit = lines.reduce((total, line) => total + line.credit, 0);

  if (totalDebit !== totalCredit) {
    throw new AppError("Journal entry is not balanced", {
      code: "UNBALANCED_JOURNAL_ENTRY",
    });
  }

  return { transaction, journalEntry, lines };
}

export async function recordOpeningBalances(
  input: unknown,
  userId: string,
): Promise<OpeningBalanceResult> {
  if (!userId) {
    throw new AuthError();
  }

  const parsed = openingBalanceInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError(
      "Invalid opening balance input",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  try {
    return await db.transaction((tx) =>
      recordOpeningBalancesWithinTransaction(parsed.data, tx, userId),
    );
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw new DBError("Failed to record opening balances", {
      operation: "recordOpeningBalances",
      cause: error,
    });
  }
}

export async function recordOpeningBalancesWithinTransaction(
  data: OpeningBalanceInput,
  tx: TransactionDb,
  userId: string,
): Promise<OpeningBalanceResult> {
  if (!userId) {
    throw new AuthError();
  }

  const [business] = await tx
    .select({ id: businesses.id })
    .from(businesses)
    .where(
      and(
        eq(businesses.id, data.businessId),
        eq(businesses.ownerId, userId),
      ),
    )
    .limit(1);

  if (!business) {
    throw new ForbiddenError("Business not found or access denied");
  }

  const [existingTransaction] = await tx
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.businessId, data.businessId))
    .limit(1);

  if (existingTransaction) {
    throw new ConflictError(
      "Opening balances can only be recorded before any transactions exist",
    );
  }

  const customerRows = data.customers.filter((row) => row.amount > 0);
  const supplierRows = data.suppliers.filter((row) => row.amount > 0);
  const customerReceivables = sumAmountsSafely(
    customerRows.map((row) => row.amount),
  );
  const supplierPayables = sumAmountsSafely(
    supplierRows.map((row) => row.amount),
  );
  const totalDebitSide = sumAmountsSafely([data.cash, data.bank]);
  const totalCreditsToCapital = sumAmountsSafely([
    totalDebitSide,
    customerReceivables,
  ]);
  const ownersCapital = totalCreditsToCapital - supplierPayables;
  const totals: OpeningBalanceTotals = {
    cash: data.cash,
    bank: data.bank,
    customerReceivables,
    supplierPayables,
    ownersCapital,
  };

  const hasOpeningBalances =
    data.cash > 0 || data.bank > 0 || customerRows.length > 0 || supplierRows.length > 0;

  if (!hasOpeningBalances) {
    return {
      businessId: data.businessId,
      openingDate: data.openingDate,
      transactions: [],
      journalEntries: [],
      journalEntryLines: [],
      customers: [],
      suppliers: [],
      totals,
    };
  }

  const requiredCodes = new Set<string>();

  if (data.cash > 0) {
    requiredCodes.add(ACCOUNT_CODES.cash);
    requiredCodes.add(ACCOUNT_CODES.ownersCapital);
  }

  if (data.bank > 0) {
    requiredCodes.add(ACCOUNT_CODES.bank);
    requiredCodes.add(ACCOUNT_CODES.ownersCapital);
  }

  if (customerRows.length > 0) {
    requiredCodes.add(ACCOUNT_CODES.accountsReceivable);
    requiredCodes.add(ACCOUNT_CODES.ownersCapital);
  }

  if (supplierRows.length > 0) {
    requiredCodes.add(ACCOUNT_CODES.accountsPayable);
    requiredCodes.add(ACCOUNT_CODES.ownersCapital);
  }

  const requiredCodeList = [...requiredCodes];
  const accountRows = await tx
    .select()
    .from(accounts)
    .where(
      and(
        eq(accounts.businessId, data.businessId),
        inArray(accounts.code, requiredCodeList),
      ),
    );
  const accountByCode = new Map(
    accountRows.map((account) => [account.code, account]),
  );
  const missingCodes = requiredCodeList.filter(
    (code) => !accountByCode.has(code),
  );

  if (missingCodes.length > 0) {
    throw new NotFoundError(
      `Missing required accounts for this business: ${missingCodes.join(", ")}`,
    );
  }

  const cashAccount = accountByCode.get(ACCOUNT_CODES.cash)!;
  const bankAccount = accountByCode.get(ACCOUNT_CODES.bank)!;
  const receivableAccount = accountByCode.get(
    ACCOUNT_CODES.accountsReceivable,
  )!;
  const payableAccount = accountByCode.get(ACCOUNT_CODES.accountsPayable)!;
  const capitalAccount = accountByCode.get(ACCOUNT_CODES.ownersCapital)!;

  const result: OpeningBalanceResult = {
    businessId: data.businessId,
    openingDate: data.openingDate,
    transactions: [],
    journalEntries: [],
    journalEntryLines: [],
    customers: [],
    suppliers: [],
    totals,
  };

  const postEntry = async (entry: OpeningBalanceEntryInput) => {
    const posted = await postOpeningBalanceEntry(tx, entry);
    result.transactions.push(posted.transaction);
    result.journalEntries.push(posted.journalEntry);
    result.journalEntryLines.push(...posted.lines);
  };

  if (data.cash > 0) {
    await postEntry({
      businessId: data.businessId,
      openingDate: data.openingDate,
      description: "Opening cash balance",
      amount: data.cash,
      debitAccountId: cashAccount.id,
      creditAccountId: capitalAccount.id,
    });
  }

  if (data.bank > 0) {
    await postEntry({
      businessId: data.businessId,
      openingDate: data.openingDate,
      description: "Opening bank balance",
      amount: data.bank,
      debitAccountId: bankAccount.id,
      creditAccountId: capitalAccount.id,
    });
  }

  for (const row of customerRows) {
    const customer = await resolveOrCreateCustomerByNameWithinTransaction(
      { businessId: data.businessId, name: row.name },
      tx,
    );

    await postEntry({
      businessId: data.businessId,
      openingDate: data.openingDate,
      description: `Opening receivable - ${customer.name}`,
      amount: row.amount,
      debitAccountId: receivableAccount.id,
      creditAccountId: capitalAccount.id,
      customerId: customer.id,
    });
    result.customers.push(customer);
  }

  for (const row of supplierRows) {
    const supplier = await resolveOrCreateSupplierByNameWithinTransaction(
      { businessId: data.businessId, name: row.name },
      tx,
    );

    await postEntry({
      businessId: data.businessId,
      openingDate: data.openingDate,
      description: `Opening payable - ${supplier.name}`,
      amount: row.amount,
      debitAccountId: capitalAccount.id,
      creditAccountId: payableAccount.id,
      supplierId: supplier.id,
    });
    result.suppliers.push(supplier);
  }

  return result;
}
